import React, { useEffect, useRef, useState } from "react";
import { Link, useHistory, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../../redux/reducers";
import {
  fetchPosts,
  fetchCategories,
  clearPosts,
} from "../../redux/actions/postsActions";
import Post from "../Post/Post";
import Pagination from "../Pagination/Pagination";
import "./Home.scss";
import Loading from "../Loading/Loading";

import { ThunkDispatch } from "redux-thunk";
import { AnyAction } from "redux";
import { IPost } from "../../types/postsTypes";

type AppDispatch = ThunkDispatch<RootState, void, AnyAction>;

const PAGE_SIZE = 5;

const Home: React.FC = () => {
  const history = useHistory();
  const location = useLocation();
  const dispatch: AppDispatch = useDispatch<AppDispatch>();
  const { posts, categories, loading, totalPages } = useSelector(
    (state: RootState) => state.posts,
  );

  const searchParams = new URLSearchParams(location.search);
  const initialSearch = searchParams.get("search") || "";
  const initialCategory = searchParams.get("category") || null;

  const [selectedCategory, setSelectedCategory] = useState<string | null>(initialCategory);
  const [page, setPage] = useState(0);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [sortBy, setSortBy] = useState("latest");
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  // Close sort dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(event.target as Node)) {
        setIsSortOpen(false);
      }
    };
    if (isSortOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isSortOpen]);

  // Debounce search query
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  useEffect(() => {
    const handler = setTimeout(() => {
      setPage(0);
      setDebouncedSearch(searchQuery);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Sync URL params → state
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlSearch = params.get("search") || "";
    const urlCategory = params.get("category") || null;
    if (urlSearch !== searchQuery) setSearchQuery(urlSearch);
    if (urlCategory !== selectedCategory) setSelectedCategory(urlCategory);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);

  // Fetch the active discrete page cleanly (no infinite scroll appending)
  useEffect(() => {
    dispatch(fetchPosts(page, PAGE_SIZE, selectedCategory, debouncedSearch, true, sortBy));
  }, [page, selectedCategory, debouncedSearch, sortBy, dispatch]);

  useEffect(() => {
    dispatch(fetchCategories());
    return () => {
      dispatch(clearPosts());
    };
  }, [dispatch]);

  const handleOnPostClick = (post: IPost) => {
    history.push(`/post/view/${post.id}`, post);
  };

  const handleCategoryClick = (categoryName: string) => {
    setPage(0);
    setSelectedCategory((prev) => (prev === categoryName ? null : categoryName));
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
    <div className="home-container">
      <div className="home">
        <header className="home__header">
          <div className="home__header-top">
            <div className="home__brand-copy">
              <div className="home__title-row">
                <h1 className="home__title">Pixel Pursuit</h1>
                <Link className="home__why-link" to="/about">
                  See why it exists &rarr;
                </Link>
              </div>
              <p className="home__intro">
                Writing on engineering, design, and ideas that matter.
              </p>
            </div>

            <div className="home__search-box">
              <svg
                className="home__search-icon"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                className="home__search-input"
                placeholder="Search title, description, content, category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && searchQuery) {
                    setPage(0);
                    setSearchQuery("");
                    setDebouncedSearch("");
                  }
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="home__search-clear"
                  aria-label="Clear search"
                  onClick={() => {
                    setPage(0);
                    setSearchQuery("");
                    setDebouncedSearch("");
                  }}
                >
                  &times;
                </button>
              )}
              <div className="home__sort-container" ref={sortRef}>
                <button
                  type="button"
                  className={`home__sort-btn ${isSortOpen ? "open" : ""}`}
                  onClick={() => setIsSortOpen((prev) => !prev)}
                  aria-label="Sort stories"
                  aria-haspopup="listbox"
                  aria-expanded={isSortOpen}
                >
                  <span>{sortBy === "latest" ? "Latest" : "Top"}</span>
                  <svg
                    width="10"
                    height="10"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>

                {isSortOpen && (
                  <div className="home__sort-menu" role="listbox">
                    <button
                      type="button"
                      className={`home__sort-option ${sortBy === "latest" ? "selected" : ""}`}
                      onClick={() => {
                        setPage(0);
                        setSortBy("latest");
                        setIsSortOpen(false);
                      }}
                      role="option"
                      aria-selected={sortBy === "latest"}
                    >
                      <span>Latest</span>
                      {sortBy === "latest" && (
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </button>
                    <button
                      type="button"
                      className={`home__sort-option ${sortBy === "likes" ? "selected" : ""}`}
                      onClick={() => {
                        setPage(0);
                        setSortBy("likes");
                        setIsSortOpen(false);
                      }}
                      role="option"
                      aria-selected={sortBy === "likes"}
                    >
                      <span>Top</span>
                      {sortBy === "likes" && (
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="home__controls">
            <div className="home__categories-filter">
              <button
                type="button"
                onClick={() => {
                  setPage(0);
                  setSelectedCategory(null);
                }}
                className={`home__category-tab ${
                  selectedCategory === null ? "active" : ""
                }`}
              >
                All stories
              </button>
              {categories.map((category) => (
                <button
                  type="button"
                  key={category.id}
                  onClick={() => handleCategoryClick(category.name)}
                  className={`home__category-tab ${
                    selectedCategory === category.name ? "active" : ""
                  }`}
                >
                  {category.name}
                </button>
              ))}
            </div>
          </div>
        </header>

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

        <div className={`home__feed ${loading && posts.length > 0 ? "is-paging" : ""}`}>
          {loading && posts.length > 0 && (
            <div className="home__paging-overlay" aria-live="polite">
              <progress aria-label="Loading stories" className="typewriter-pager__spinner typewriter-pager__spinner--lg" />
              <span>Loading sheet&hellip;</span>
            </div>
          )}
          {isInitialLoad ? (
            <Loading />
          ) : posts.length === 0 && !loading ? (
            <p className="no-posts">No stories found.</p>
          ) : (
            posts.map((post) => (
              <Post
                key={post.id}
                post={post}
                handleOnPostClick={handleOnPostClick}
              />
            ))
          )}
        </div>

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
    </div>
  );
};

export default Home;
