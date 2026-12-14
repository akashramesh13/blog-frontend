import React, { useCallback, useEffect, useState } from "react";
import "./TableOfContents.scss";

interface TocItem {
  id: string;
  text: string;
  level: number;
}

interface TocNode extends TocItem {
  children: TocNode[];
}

interface TableOfContentsProps {
  content?: any;
  containerSelector?: string;
}

const HEADING_SELECTOR = "h1, h2, h3, h4";

const TableOfContents: React.FC<TableOfContentsProps> = ({
  content,
  containerSelector = ".post-view__body",
}) => {
  const [items, setItems] = useState<TocItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  const syncHeadingsFromDom = useCallback((): TocItem[] => {
    const container = document.querySelector(containerSelector);
    if (!container) return [];

    const headingEls = Array.from(
      container.querySelectorAll<HTMLElement>(HEADING_SELECTOR),
    );

    const collected: TocItem[] = [];
    let counter = 0;

    headingEls.forEach((el) => {
      const text = (el.textContent || "").replace(/\u00a0/g, " ").trim();
      if (!text) return;

      const id = `toc-heading-${counter++}`;
      if (el.id !== id) {
        el.id = id;
      }
      el.style.scrollMarginTop = "76px";

      const level = parseInt(el.tagName.replace(/^H/i, ""), 10) || 2;
      collected.push({ id, text, level });
    });

    setItems((prev) => {
      if (
        prev.length === collected.length &&
        prev.every(
          (item, i) =>
            item.id === collected[i].id &&
            item.text === collected[i].text &&
            item.level === collected[i].level,
        )
      ) {
        return prev;
      }
      return collected;
    });

    return collected;
  }, [containerSelector]);

  useEffect(() => {
    syncHeadingsFromDom();
    const rafId = window.requestAnimationFrame(() => syncHeadingsFromDom());
    const timeoutId = window.setTimeout(() => syncHeadingsFromDom(), 80);

    const container = document.querySelector(containerSelector);
    let observer: MutationObserver | null = null;
    if (container) {
      observer = new MutationObserver(() => {
        syncHeadingsFromDom();
      });
      observer.observe(container, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      if (observer) observer.disconnect();
    };
  }, [content, containerSelector, syncHeadingsFromDom]);

  // Highlight active heading while reading
  useEffect(() => {
    if (!items.length) return;

    const handleScroll = () => {
      let currentActive: string | null = null;
      for (const item of items) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= 120) {
          currentActive = item.id;
        } else {
          break;
        }
      }
      if (currentActive !== null) {
        setActiveId(currentActive);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [items]);

  const buildTree = (list: TocItem[]): TocNode[] => {
    const tree: TocNode[] = [];
    const stack: TocNode[] = [];

    list.forEach((item) => {
      const node: TocNode = { ...item, children: [] };

      while (stack.length && stack[stack.length - 1].level >= item.level) {
        stack.pop();
      }

      if (stack.length === 0) {
        tree.push(node);
      } else {
        stack[stack.length - 1].children.push(node);
      }

      stack.push(node);
    });

    return tree;
  };

  const scrollTo = (id: string) => {
    // Re-ensure DOM heading IDs exist even if ReactQuill re-rendered
    syncHeadingsFromDom();
    const el = document.getElementById(id);
    if (!el) return;

    setActiveId(id);
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const renderTree = (nodes: TocNode[]) => {
    return (
      <ul className="toc-list">
        {nodes.map((node) => (
          <li key={node.id}>
            <button
              type="button"
              className={`toc-item level-${node.level} ${
                activeId === node.id ? "active" : ""
              }`}
              onClick={() => scrollTo(node.id)}
            >
              {node.text}
            </button>

            {node.children.length > 0 && renderTree(node.children)}
          </li>
        ))}
      </ul>
    );
  };

  if (!items.length) return null;

  const tree = buildTree(items);

  return (
    <nav className="toc" aria-label="Table of contents">
      <div className="toc-title">Contents</div>
      {renderTree(tree)}
    </nav>
  );
};

export default TableOfContents;
