import React from "react";
import { Link, useLocation } from "react-router-dom";
import "./Footer.scss";

const Footer: React.FC = () => {
  const location = useLocation();
  const isAbout = location.pathname === "/about";
  const isEssays = location.pathname === "/essays";

  return (
    <footer className="footer">
      <div className="footer__inner">
        <p className="footer__privacy">
          Private &amp; friendly &middot; Zero tracking, no personal data collected
        </p>
        <div className="footer__links">
          <Link to="/about" className={isAbout ? "is-active" : undefined}>
            About
          </Link>
          <span>&middot;</span>
          <Link to="/essays" className={isEssays ? "is-active" : undefined}>
            Essays
          </Link>
          <span>&middot;</span>
          <span>Made in Chennai</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
