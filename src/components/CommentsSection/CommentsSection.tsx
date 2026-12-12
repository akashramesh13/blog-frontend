import React, { useEffect, useState, useCallback } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import axios from "../../helpers/axios";
import { RootState } from "../../redux/reducers";
import { formatDate } from "../../utils/formatDate";
import AvatarImage from "../AvatarImage/AvatarImage";
import "./CommentsSection.scss";

export interface IComment {
  id: string;
  postId: string;
  content: string;
  authorName: string;
  authorAvatar?: string | null;
  anonymous: boolean;
  createdAt: string;
  canDelete: boolean;
}

interface CommentsSectionProps {
  postId: string;
  isApproved: boolean;
}

const MAX_COMMENT_LENGTH = 2000;

const CommentsSection: React.FC<CommentsSectionProps> = ({ postId, isApproved }) => {
  const { userInfo } = useSelector((state: RootState) => state.auth);

  const [comments, setComments] = useState<IComment[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string>("");
  const [content, setContent] = useState<string>("");
  const [guestName, setGuestName] = useState<string>("");
  const [postAnonymously, setPostAnonymously] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchComments = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await axios.get<IComment[]>(`/posts/${postId}/comments`);
      setComments(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      setLoadError(err?.response?.data?.message || "Comments are unavailable right now.");
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    if (postId && isApproved) {
      fetchComments();
    } else {
      setLoading(false);
    }
  }, [postId, isApproved, fetchComments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) {
      toast.error("Write a comment before posting.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        content: trimmed,
        anonymous: postAnonymously,
        authorName: !userInfo && !postAnonymously ? guestName.trim() : "",
      };

      const res = await axios.post<IComment>(`/posts/${postId}/comments`, payload);
      setComments((prev) => [res.data, ...prev]);
      setContent("");
      if (postAnonymously) {
        setGuestName("");
      }
      toast.success(res.data.anonymous ? "Posted anonymously" : "Comment posted");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.response?.data?.error || "Could not post comment.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    setDeletingId(commentId);
    try {
      await axios.delete(`/posts/${postId}/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      toast.success("Comment removed");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Could not delete comment.");
    } finally {
      setDeletingId(null);
    }
  };

  if (!isApproved) {
    return null;
  }

  return (
    <section className="comments-section" aria-label="Comments">
      <div className="comments-section__header">
        <div>
          <h3 className="comments-section__title">
            Comments <span className="comments-section__count">({comments.length})</span>
          </h3>
          <p className="comments-section__privacy">
            Private &amp; friendly &mdash; no tracking, no personal data collected. Anyone can reply, or choose anonymous.{" "}
            <Link to="/about">Read more</Link>
          </p>
        </div>
      </div>

      <form className="comments-composer" onSubmit={handleSubmit}>
        <label htmlFor="comment-input" className="visually-hidden">
          Write a comment
        </label>
        <textarea
          id="comment-input"
          className="comments-composer__textarea"
          placeholder="Share your thoughts on this essay..."
          rows={3}
          maxLength={MAX_COMMENT_LENGTH}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && content.trim() && !submitting) {
              e.preventDefault();
              handleSubmit(e as unknown as React.FormEvent);
            }
          }}
          disabled={submitting}
        />

        <div className="comments-composer__footer">
          <div className="comments-composer__identity">
            {!userInfo && !postAnonymously && (
              <div className="comments-composer__guest-field">
                <label htmlFor="comment-guest-name" className="visually-hidden">
                  Optional display name
                </label>
                <input
                  id="comment-guest-name"
                  type="text"
                  className="comments-composer__name-input"
                  placeholder="Name (optional, or stay anonymous)"
                  maxLength={60}
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  disabled={submitting}
                />
              </div>
            )}

            <label className="comments-composer__anon-toggle">
              <input
                type="checkbox"
                checked={postAnonymously}
                onChange={(e) => setPostAnonymously(e.target.checked)}
                disabled={submitting}
              />
              <span>
                {userInfo
                  ? "Post anonymously (don't show or save my account)"
                  : "Post as Anonymous"}
              </span>
            </label>

            {userInfo && (
              <span className="comments-composer__status">
                {postAnonymously
                  ? "Saved with zero user data"
                  : `Showing as ${userInfo.username}`}
              </span>
            )}
          </div>

          <div className="comments-composer__actions">
            {content.length > 0 && (
              <span className="comments-composer__char-count">
                {content.length}/{MAX_COMMENT_LENGTH}
              </span>
            )}
            <button
              type="submit"
              className="comments-composer__submit"
              disabled={submitting || !content.trim()}
            >
              {submitting ? "Posting..." : "Post Comment"}
            </button>
          </div>
        </div>
      </form>

      {loading ? (
        <p className="comments-section__state">Loading discussion...</p>
      ) : loadError ? (
        <p className="comments-section__state error">{loadError}</p>
      ) : comments.length === 0 ? (
        <p className="comments-section__state">
          No comments yet. Be the first to leave a thoughtful note&mdash;with an account or completely anonymously.
        </p>
      ) : (
        <ul className="comments-list">
          {comments.map((comment) => {
            const initial = (comment.authorName || "A").charAt(0).toUpperCase();
            return (
              <li key={comment.id} className="comment-card">
                <div className="comment-card__top">
                  <div className="comment-card__author-wrap">
                    {!comment.anonymous && comment.authorAvatar ? (
                      <AvatarImage
                        avatarString={comment.authorAvatar}
                        size={28}
                        className="comment-card__avatar"
                        fallback={
                          <span className="comment-card__initial" aria-hidden="true">
                            {initial}
                          </span>
                        }
                      />
                    ) : (
                      <span
                        className={`comment-card__initial ${comment.anonymous ? "is-anon" : ""}`}
                        aria-hidden="true"
                      >
                        {comment.anonymous ? "A" : initial}
                      </span>
                    )}

                    <span className="comment-card__author">
                      {comment.authorName || "Anonymous"}
                    </span>

                    {comment.anonymous && (
                      <span className="comment-card__anon-badge">Anonymous</span>
                    )}
                  </div>

                  <div className="comment-card__meta">
                    <time className="comment-card__date" dateTime={comment.createdAt}>
                      {formatDate(comment.createdAt)}
                    </time>
                    {comment.canDelete && (
                      <button
                        type="button"
                        className="comment-card__delete"
                        onClick={() => handleDelete(comment.id)}
                        disabled={deletingId === comment.id}
                        aria-label="Delete comment"
                        title="Delete comment"
                      >
                        {deletingId === comment.id ? "..." : "Delete"}
                      </button>
                    )}
                  </div>
                </div>
                <p className="comment-card__body">{comment.content}</p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default CommentsSection;
