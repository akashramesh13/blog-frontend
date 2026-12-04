import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "../../helpers/axios";
import { RootState } from "../../redux/reducers";
import { ICategory, IPost } from "../../types/postsTypes";
import { UserInfo } from "../../types/authTypes";
import { formatDate } from "../../utils/formatDate";
import Loading from "../Loading/Loading";
import DeleteModal from "../DeleteModal/DeleteModal";
import ConfirmModal from "../ConfirmModal/ConfirmModal";
import toast from "react-hot-toast";
import "./AdminDashboard.scss";

interface AdminStats {
  pendingPostsCount: number;
  totalPostsCount: number;
  pendingUsersCount: number;
  totalUsersCount: number;
  totalCategoriesCount: number;
}

type ActiveTab = "posts" | "users" | "categories";
type PostStatusFilter = "ALL" | "PENDING" | "APPROVED" | "REJECTED";
type UserFilter = "PENDING" | "ALL" | "ADMITTED";

const PAGE_SIZE = 20;

const AdminDashboard: React.FC = () => {
  const { userInfo: currentAdmin } = useSelector((state: RootState) => state.auth);

  const [activeTab, setActiveTab] = useState<ActiveTab>("posts");
  const [stats, setStats] = useState<AdminStats>({
    pendingPostsCount: 0,
    totalPostsCount: 0,
    pendingUsersCount: 0,
    totalUsersCount: 0,
    totalCategoriesCount: 0,
  });

  // Posts state
  const [posts, setPosts] = useState<IPost[]>([]);
  const [postFilter, setPostFilter] = useState<PostStatusFilter>("ALL");
  const [postSearch, setPostSearch] = useState("");
  const [debouncedPostSearch, setDebouncedPostSearch] = useState("");
  const [postPage, setPostPage] = useState(0);
  const [postTotalPages, setPostTotalPages] = useState(0);
  const [loadingPosts, setLoadingPosts] = useState(false);

  // Users state
  const [users, setUsers] = useState<UserInfo[]>([]);
  const [userFilter, setUserFilter] = useState<UserFilter>("PENDING");
  const [userSearch, setUserSearch] = useState("");
  const [debouncedUserSearch, setDebouncedUserSearch] = useState("");
  const [userPage, setUserPage] = useState(0);
  const [userTotalPages, setUserTotalPages] = useState(0);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Categories state
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState("");

  // Action states & modals
  const [busyId, setBusyId] = useState<string | null>(null);
  const [postToDelete, setPostToDelete] = useState<IPost | null>(null);
  const [userToRevoke, setUserToRevoke] = useState<UserInfo | null>(null);
  const [userToDelete, setUserToDelete] = useState<UserInfo | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<ICategory | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedPostSearch(postSearch), 300);
    return () => clearTimeout(t);
  }, [postSearch]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedUserSearch(userSearch), 300);
    return () => clearTimeout(t);
  }, [userSearch]);

  const fetchStats = useCallback(async () => {
    try {
      const { data } = await axios.get<AdminStats>("/admin/stats");
      setStats(data);
    } catch (err) {
      console.error("Failed to fetch admin stats", err);
    }
  }, []);

  const fetchAdminPosts = useCallback(
    async (pageToLoad: number, append: boolean) => {
      setLoadingPosts(true);
      try {
        const params = new URLSearchParams({
          status: postFilter,
          page: String(pageToLoad),
          size: String(PAGE_SIZE),
        });
        if (debouncedPostSearch.trim()) {
          params.set("search", debouncedPostSearch.trim());
        }
        const { data } = await axios.get(`/admin/posts?${params.toString()}`);
        const content: IPost[] = data.content || [];
        setPosts((prev) => (append ? [...prev, ...content] : content));
        setPostTotalPages(data.totalPages || 0);
        setPostPage(pageToLoad);
      } catch (err: any) {
        toast.error(err?.response?.data?.error || "Failed to load posts");
      } finally {
        setLoadingPosts(false);
      }
    },
    [postFilter, debouncedPostSearch]
  );

  const fetchAdminUsers = useCallback(
    async (pageToLoad: number, append: boolean) => {
      setLoadingUsers(true);
      try {
        const params = new URLSearchParams({
          filter: userFilter,
          page: String(pageToLoad),
          size: String(PAGE_SIZE),
        });
        if (debouncedUserSearch.trim()) {
          params.set("search", debouncedUserSearch.trim());
        }
        const { data } = await axios.get(`/admin/users?${params.toString()}`);
        const content: UserInfo[] = data.content || [];
        setUsers((prev) => (append ? [...prev, ...content] : content));
        setUserTotalPages(data.totalPages || 0);
        setUserPage(pageToLoad);
      } catch (err: any) {
        toast.error(err?.response?.data?.error || "Failed to load users");
      } finally {
        setLoadingUsers(false);
      }
    },
    [userFilter, debouncedUserSearch]
  );

  const fetchAdminCategories = useCallback(async () => {
    setLoadingCategories(true);
    try {
      const { data } = await axios.get<ICategory[]>("/category/");
      setCategories(data || []);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to load categories");
    } finally {
      setLoadingCategories(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (activeTab === "posts") {
      fetchAdminPosts(0, false);
    } else if (activeTab === "users") {
      fetchAdminUsers(0, false);
    } else if (activeTab === "categories") {
      fetchAdminCategories();
    }
  }, [activeTab, fetchAdminPosts, fetchAdminUsers, fetchAdminCategories]);

  // ── Post Moderation ─────────────────────────────────────────────────────
  const handlePostModeration = async (postId: string, action: "approve" | "reject") => {
    setBusyId(postId);
    try {
      const { data } = await axios.put<IPost>(`/admin/posts/${postId}/${action}`);
      setPosts((prev) => {
        if (postFilter !== "ALL" && data.status !== postFilter) {
          return prev.filter((item) => item.id !== postId);
        }
        return prev.map((item) => (item.id === postId ? data : item));
      });
      await fetchStats();
      toast.success(action === "approve" ? "Story approved and published" : "Story rejected");
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to update story status");
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDeletePost = async () => {
    if (!postToDelete?.id) return;
    const targetId = postToDelete.id;
    setBusyId(targetId);
    try {
      await axios.delete(`/admin/posts/${targetId}`);
      setPosts((prev) => prev.filter((item) => item.id !== targetId));
      setPostToDelete(null);
      await fetchStats();
      toast.success("Story permanently deleted");
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to delete story");
    } finally {
      setBusyId(null);
    }
  };

  // ── User Management ─────────────────────────────────────────────────────
  const handleAdmitUser = async (user: UserInfo) => {
    setBusyId(user.id);
    try {
      const { data } = await axios.put<UserInfo>(`/admin/users/${user.id}/admit`);
      setUsers((prev) => {
        if (userFilter === "PENDING") {
          return prev.filter((u) => u.id !== user.id);
        }
        return prev.map((u) => (u.id === user.id ? data : u));
      });
      await fetchStats();
      toast.success(`${user.username} admitted as a writer`);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to admit user");
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmRevokeUser = async () => {
    if (!userToRevoke?.id) return;
    const target = userToRevoke;
    setBusyId(target.id);
    try {
      const { data } = await axios.put<UserInfo>(`/admin/users/${target.id}/revoke`);
      setUsers((prev) => {
        if (userFilter === "ADMITTED") {
          return prev.filter((u) => u.id !== target.id);
        }
        return prev.map((u) => (u.id === target.id ? data : u));
      });
      setUserToRevoke(null);
      await fetchStats();
      toast.success(`Revoked write access for @${target.username}`);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to revoke admission");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleRole = async (user: UserInfo) => {
    const nextRole = user.role === "ADMIN" ? "USER" : "ADMIN";
    setBusyId(user.id);
    try {
      const { data } = await axios.put<UserInfo>(`/admin/users/${user.id}/role`, {
        role: nextRole,
      });
      setUsers((prev) => prev.map((u) => (u.id === user.id ? data : u)));
      await fetchStats();
      toast.success(
        nextRole === "ADMIN"
          ? `@${user.username} promoted to Administrator`
          : `@${user.username} changed to regular User`
      );
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to update role");
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!userToDelete?.id) return;
    const target = userToDelete;
    setBusyId(target.id);
    try {
      await axios.delete(`/admin/users/${target.id}`);
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      setUserToDelete(null);
      await fetchStats();
      toast.success(`Removed @${target.username} and their posts`);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to delete user");
    } finally {
      setBusyId(null);
    }
  };

  // ── Category Management ─────────────────────────────────────────────────
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    setBusyId("create-cat");
    try {
      const { data } = await axios.post<ICategory>("/admin/categories", { name: trimmed });
      setCategories((prev) => [...prev, data]);
      setNewCategoryName("");
      await fetchStats();
      toast.success(`Category "${data.name}" added`);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to create category");
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveRenameCategory = async (catId: string) => {
    const trimmed = editingCategoryName.trim();
    if (!trimmed) return;
    setBusyId(catId);
    try {
      const { data } = await axios.put<ICategory>(`/admin/categories/${catId}`, {
        name: trimmed,
      });
      setCategories((prev) => prev.map((c) => (c.id === catId ? data : c)));
      setEditingCategoryId(null);
      setEditingCategoryName("");
      toast.success(`Renamed category to "${data.name}"`);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to rename category");
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDeleteCategory = async () => {
    if (!categoryToDelete?.id) return;
    const target = categoryToDelete;
    setBusyId(target.id);
    try {
      await axios.delete(`/admin/categories/${target.id}`);
      setCategories((prev) => prev.filter((c) => c.id !== target.id));
      setCategoryToDelete(null);
      await fetchStats();
      toast.success(`Deleted category "${target.name}"`);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to delete category");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="admin-dashboard">
      <header className="admin-dashboard__header">
        <span className="admin-dashboard__eyebrow">Administration</span>
        <h1 className="admin-dashboard__title">Editorial Control</h1>
        <p className="admin-dashboard__subtitle">
          Approve story submissions, edit or delete any post, admit writers, and manage categories.
        </p>
      </header>

      <section className="admin-dashboard__stats" aria-label="Moderation summary">
        <button
          type="button"
          className="stat-card highlight"
          onClick={() => {
            setActiveTab("posts");
            setPostFilter("PENDING");
          }}
        >
          <span className="stat-card__value">{stats.pendingPostsCount}</span>
          <span className="stat-card__label">Pending Stories</span>
        </button>

        <button
          type="button"
          className="stat-card highlight"
          onClick={() => {
            setActiveTab("users");
            setUserFilter("PENDING");
          }}
        >
          <span className="stat-card__value">{stats.pendingUsersCount}</span>
          <span className="stat-card__label">Pending Users</span>
        </button>

        <button
          type="button"
          className="stat-card"
          onClick={() => {
            setActiveTab("posts");
            setPostFilter("ALL");
          }}
        >
          <span className="stat-card__value">{stats.totalPostsCount}</span>
          <span className="stat-card__label">Total Stories</span>
        </button>

        <button
          type="button"
          className="stat-card"
          onClick={() => {
            setActiveTab("categories");
          }}
        >
          <span className="stat-card__value">{stats.totalCategoriesCount}</span>
          <span className="stat-card__label">Categories</span>
        </button>
      </section>

      <div className="admin-dashboard__tabs-bar">
        <div className="segmented-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "posts"}
            className={`segmented-tab ${activeTab === "posts" ? "active" : ""}`}
            onClick={() => setActiveTab("posts")}
          >
            Stories
            {stats.pendingPostsCount > 0 && (
              <span className="tab-badge">{stats.pendingPostsCount}</span>
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "users"}
            className={`segmented-tab ${activeTab === "users" ? "active" : ""}`}
            onClick={() => setActiveTab("users")}
          >
            Users
            {stats.pendingUsersCount > 0 && (
              <span className="tab-badge">{stats.pendingUsersCount}</span>
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "categories"}
            className={`segmented-tab ${activeTab === "categories" ? "active" : ""}`}
            onClick={() => setActiveTab("categories")}
          >
            Categories
          </button>
        </div>
      </div>

      {activeTab === "posts" && (
        <section className="admin-panel" aria-label="Manage stories">
          <div className="admin-panel__toolbar">
            <div className="filter-pills">
              {(["ALL", "PENDING", "APPROVED", "REJECTED"] as PostStatusFilter[]).map((status) => (
                <button
                  key={status}
                  type="button"
                  className={`filter-pill ${postFilter === status ? "active" : ""}`}
                  onClick={() => setPostFilter(status)}
                >
                  {status === "ALL"
                    ? "All"
                    : status.charAt(0) + status.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
            <input
              type="text"
              className="admin-search-input"
              placeholder="Search stories by title..."
              value={postSearch}
              onChange={(e) => setPostSearch(e.target.value)}
            />
          </div>

          {loadingPosts && posts.length === 0 ? (
            <div className="admin-panel__loading">
              <Loading />
            </div>
          ) : posts.length === 0 ? (
            <div className="admin-panel__empty">
              <p>No stories match this filter.</p>
            </div>
          ) : (
            <div className="admin-list">
              {posts.map((post) => {
                const postId = post.id || "";
                const status = (post.status || "APPROVED").toUpperCase();
                const isBusy = busyId === postId;
                return (
                  <div key={postId} className="admin-row">
                    <div className="admin-row__main">
                      <div className="admin-row__meta">
                        <span className={`mod-pill status-${status.toLowerCase()}`}>
                          {status === "PENDING"
                            ? "Pending Review"
                            : status === "REJECTED"
                            ? "Rejected"
                            : "Approved"}
                        </span>
                        {post.category && (
                          <span className="admin-row__category">{post.category.name}</span>
                        )}
                        <span className="admin-row__date">{formatDate(post.createdAt)}</span>
                      </div>

                      <Link to={`/post/view/${postId}`} className="admin-row__title">
                        {post.title}
                      </Link>

                      <div className="admin-row__submeta">
                        <span>By @{post.user?.username || "Unknown"}</span>
                        {post.subtitle && <span className="dot">&bull;</span>}
                        {post.subtitle && (
                          <span className="admin-row__excerpt">{post.subtitle}</span>
                        )}
                      </div>
                    </div>

                    <div className="admin-row__actions">
                      <Link to={`/post/view/${postId}`} className="action-btn subtle">
                        View
                      </Link>
                      <Link to={`/post/edit/${postId}`} className="action-btn subtle">
                        Edit
                      </Link>
                      {status !== "APPROVED" && (
                        <button
                          type="button"
                          className="action-btn approve"
                          disabled={isBusy}
                          onClick={() => handlePostModeration(postId, "approve")}
                        >
                          Approve
                        </button>
                      )}
                      {status !== "REJECTED" && (
                        <button
                          type="button"
                          className="action-btn warn"
                          disabled={isBusy}
                          onClick={() => handlePostModeration(postId, "reject")}
                        >
                          Reject
                        </button>
                      )}
                      <button
                        type="button"
                        className="action-btn danger"
                        disabled={isBusy}
                        onClick={() => setPostToDelete(post)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {postPage + 1 < postTotalPages && (
            <div className="admin-panel__load-more">
              <button
                type="button"
                className="load-more-btn"
                disabled={loadingPosts}
                onClick={() => fetchAdminPosts(postPage + 1, true)}
              >
                {loadingPosts ? "Loading..." : "Load More Stories"}
              </button>
            </div>
          )}
        </section>
      )}

      {activeTab === "users" && (
        <section className="admin-panel" aria-label="Manage user admissions">
          <div className="admin-panel__toolbar">
            <div className="filter-pills">
              {(["PENDING", "ALL", "ADMITTED"] as UserFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`filter-pill ${userFilter === f ? "active" : ""}`}
                  onClick={() => setUserFilter(f)}
                >
                  {f === "PENDING"
                    ? "Pending Admission"
                    : f === "ALL"
                    ? "All Users"
                    : "Admitted"}
                </button>
              ))}
            </div>
            <input
              type="text"
              className="admin-search-input"
              placeholder="Search users by username..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
          </div>

          {loadingUsers && users.length === 0 ? (
            <div className="admin-panel__loading">
              <Loading />
            </div>
          ) : users.length === 0 ? (
            <div className="admin-panel__empty">
              <p>No users match this filter.</p>
            </div>
          ) : (
            <div className="admin-list">
              {users.map((user) => {
                const isUserAdmin = user.role === "ADMIN";
                const isUserAdmitted = isUserAdmin || user.admitted === true;
                const isSelf = currentAdmin?.id === user.id;
                const isBusy = busyId === user.id;

                return (
                  <div key={user.id} className="admin-row">
                    <div className="admin-row__main">
                      <div className="admin-row__meta">
                        <span
                          className={`mod-pill ${
                            isUserAdmin
                              ? "role-admin"
                              : isUserAdmitted
                              ? "status-approved"
                              : "status-pending"
                          }`}
                        >
                          {isUserAdmin
                            ? "Administrator"
                            : isUserAdmitted
                            ? "Admitted Writer"
                            : "Pending Admission"}
                        </span>
                        {user.createdAt && (
                          <span className="admin-row__date">
                            Joined {formatDate(user.createdAt)}
                          </span>
                        )}
                      </div>

                      <div className="admin-row__title">
                        @{user.username} {isSelf && <span className="self-tag">(You)</span>}
                      </div>
                      {user.profileTitle && (
                        <div className="admin-row__submeta">{user.profileTitle}</div>
                      )}
                    </div>

                    <div className="admin-row__actions">
                      <Link to={`/profile/${user.id}`} className="action-btn subtle">
                        Profile
                      </Link>
                      {!isUserAdmin && !isUserAdmitted && (
                        <button
                          type="button"
                          className="action-btn approve"
                          disabled={isBusy}
                          onClick={() => handleAdmitUser(user)}
                        >
                          Admit Writer
                        </button>
                      )}
                      {!isUserAdmin && isUserAdmitted && (
                        <button
                          type="button"
                          className="action-btn warn"
                          disabled={isBusy}
                          onClick={() => setUserToRevoke(user)}
                        >
                          Revoke
                        </button>
                      )}
                      {!isSelf && (
                        <button
                          type="button"
                          className="action-btn subtle"
                          disabled={isBusy}
                          onClick={() => handleToggleRole(user)}
                        >
                          {isUserAdmin ? "Make User" : "Make Admin"}
                        </button>
                      )}
                      {!isUserAdmin && !isSelf && (
                        <button
                          type="button"
                          className="action-btn danger"
                          disabled={isBusy}
                          onClick={() => setUserToDelete(user)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {userPage + 1 < userTotalPages && (
            <div className="admin-panel__load-more">
              <button
                type="button"
                className="load-more-btn"
                disabled={loadingUsers}
                onClick={() => fetchAdminUsers(userPage + 1, true)}
              >
                {loadingUsers ? "Loading..." : "Load More Users"}
              </button>
            </div>
          )}
        </section>
      )}

      {activeTab === "categories" && (
        <section className="admin-panel" aria-label="Manage categories">
          <form className="admin-panel__toolbar" onSubmit={handleCreateCategory}>
            <input
              type="text"
              className="admin-search-input category-add-input"
              placeholder="New category name..."
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
            />
            <button
              type="submit"
              className="action-btn approve"
              disabled={!newCategoryName.trim() || busyId === "create-cat"}
            >
              Add Category
            </button>
          </form>

          {loadingCategories ? (
            <div className="admin-panel__loading">
              <Loading />
            </div>
          ) : categories.length === 0 ? (
            <div className="admin-panel__empty">
              <p>No categories yet.</p>
            </div>
          ) : (
            <div className="admin-list">
              {categories.map((cat) => {
                const isEditing = editingCategoryId === cat.id;
                const isBusy = busyId === cat.id;
                return (
                  <div key={cat.id} className="admin-row">
                    <div className="admin-row__main">
                      {isEditing ? (
                        <input
                          type="text"
                          className="admin-search-input"
                          value={editingCategoryName}
                          onChange={(e) => setEditingCategoryName(e.target.value)}
                          autoFocus
                        />
                      ) : (
                        <div className="admin-row__title">{cat.name}</div>
                      )}
                    </div>
                    <div className="admin-row__actions">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            className="action-btn approve"
                            disabled={isBusy || !editingCategoryName.trim()}
                            onClick={() => handleSaveRenameCategory(cat.id)}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            className="action-btn subtle"
                            onClick={() => {
                              setEditingCategoryId(null);
                              setEditingCategoryName("");
                            }}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="action-btn subtle"
                            onClick={() => {
                              setEditingCategoryId(cat.id);
                              setEditingCategoryName(cat.name);
                            }}
                          >
                            Rename
                          </button>
                          <button
                            type="button"
                            className="action-btn danger"
                            disabled={isBusy}
                            onClick={() => setCategoryToDelete(cat)}
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      <DeleteModal
        isOpen={!!postToDelete}
        onClose={() => setPostToDelete(null)}
        onConfirm={handleConfirmDeletePost}
        title={postToDelete?.title || ""}
      />

      <ConfirmModal
        isOpen={!!userToRevoke}
        onClose={() => setUserToRevoke(null)}
        onConfirm={handleConfirmRevokeUser}
        title="Revoke Writer Admission"
        message={`Are you sure you want to revoke write access for @${userToRevoke?.username}? They will no longer be able to write or submit posts until re-admitted.`}
        confirmText="Revoke"
        cancelText="Cancel"
      />

      <ConfirmModal
        isOpen={!!userToDelete}
        onClose={() => setUserToDelete(null)}
        onConfirm={handleConfirmDeleteUser}
        title="Delete User Account"
        message={`Are you sure you want to permanently delete @${userToDelete?.username} and all posts they authored? This action cannot be undone.`}
        confirmText="Delete User"
        cancelText="Cancel"
      />

      <ConfirmModal
        isOpen={!!categoryToDelete}
        onClose={() => setCategoryToDelete(null)}
        onConfirm={handleConfirmDeleteCategory}
        title="Delete Category"
        message={`Delete "${categoryToDelete?.name}"? Stories previously assigned to it will remain published without this category tag.`}
        confirmText="Delete"
        cancelText="Cancel"
      />
    </div>
  );
};

export default AdminDashboard;
