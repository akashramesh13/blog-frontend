import React, { useEffect, useState } from "react";
import { useHistory } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../../redux/reducers";
import { fetchPosts, clearPosts } from "../../redux/actions/postsActions";
import Post from "../Post/Post";
import Pagination from "../Pagination/Pagination";
import "./Essays.scss";
import Loading from "../Loading/Loading";
import { ThunkDispatch } from "redux-thunk";
import { AnyAction } from "redux";
import { IPost } from "../../types/postsTypes";

type AppDispatch = ThunkDispatch<RootState, void, AnyAction>;

const PAGE_SIZE = 5;

const Essays: React.FC = () => {
  const history = useHistory();
  const dispatch: AppDispatch = useDispatch<AppDispatch>();
  const { posts, loading, totalPages } = useSelector(
    (state: RootState) => state.posts,
  );

  const [page, setPage] = useState(0);

  useEffect(() => {
    dispatch(fetchPosts(page, PAGE_SIZE, null, "", true, "latest"));
  }, [page, dispatch]);

  useEffect(() => {
    return () => {
      dispatch(clearPosts());
    };
  }, [dispatch]);

  const handleOnPostClick = (post: IPost) => {
    history.push(`/post/view/${post.id}`, post);
  };

  const handlePageChange = (nextPage: number, scrollToTop = false) => {
    if (nextPage < 0 || nextPage >= totalPages || nextPage === page) return;
    setPage(nextPage);
    if (scrollToTop) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const isInitialLoad = loading && posts.length === 0;

  return (
    <div className="essays-container">
      <div className="essays-header">
        <h1>All Essays</h1>
        <p>Explore the complete archive of Pixel Pursuit.</p>
      </div>

      {!isInitialLoad && posts.length > 0 && (
        <Pagination
          position="top"
          currentPage={page}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          disabled={loading}
          loading={loading}
        />
      )}

      {isInitialLoad ? (
        <Loading />
      ) : (
        <div
          className={`essays-grid ${loading && posts.length > 0 ? "is-paging" : ""}`}
          style={{ marginTop: "1.25rem" }}
        >
          {loading && posts.length > 0 && (
            <div className="home__paging-overlay" aria-live="polite">
              <progress aria-label="Loading stories" className="typewriter-pager__spinner typewriter-pager__spinner--lg" />
              <span>Loading sheet&hellip;</span>
            </div>
          )}
          {posts.map((post) => (
            <div key={post.id} className="grid-item-wrapper">
              <Post post={post} handleOnPostClick={handleOnPostClick} />
            </div>
          ))}
        </div>
      )}

      {!isInitialLoad && posts.length > 0 && (
        <Pagination
          position="bottom"
          currentPage={page}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          disabled={loading}
          loading={loading}
        />
      )}
    </div>
  );
};

export default Essays;
