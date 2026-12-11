import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { RootState } from "../../redux/reducers";
import "./About.scss";

const About: React.FC = () => {
  const { userInfo } = useSelector((state: RootState) => state.auth);
  const canWrite = userInfo?.role === "ADMIN" || userInfo?.admitted === true;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="about-page">
      <section className="about-hero">
        <span className="about-hero__badge">About Pixel Pursuit &middot; Private &middot; Zero Data Collected</span>
        <h1 className="about-hero__title">
          A quiet home for
          <br />
          honest writing.
        </h1>
        <p className="about-hero__lead">
          Pixel Pursuit is a calm place to read long-form essays, share thoughtful replies,
          and publish ideas that last&mdash;built without ad networks, pop-ups,
          analytics scripts, or surveillance.
        </p>

        <div className="about-hero__actions">
          <Link to="/" className="about-cta about-cta--primary">
            Start reading
          </Link>
          <Link to="/essays" className="about-cta about-cta--secondary">
            Browse all essays
          </Link>
          {canWrite ? (
            <Link to="/post/new" className="about-cta about-cta--secondary">
              Write a story
            </Link>
          ) : !userInfo ? (
            <Link to="/register" className="about-cta about-cta--secondary">
              Join &amp; write
            </Link>
          ) : null}
        </div>
      </section>

      <section className="about-pillars" aria-label="Core principles">
        <article className="about-pillar">
          <span className="about-pillar__label">Privacy First</span>
          <h2>Nothing tracked. Nothing collected.</h2>
          <p>
            Every essay loads cleanly without third-party analytics, fingerprinting, or
            advertising trackers. Reading here never creates a profile on you.
          </p>
        </article>

        <article className="about-pillar">
          <span className="about-pillar__label">Open Discussion</span>
          <h2>Comment as yourself, or stay anonymous.</h2>
          <p>
            Anyone can join the conversation on any story without creating an account.
            Toggle <strong>Post anonymously</strong> anytime&mdash;even when signed in&mdash;and
            zero identifying information is ever written to the database.
          </p>
        </article>

        <article className="about-pillar">
          <span className="about-pillar__label">Craft &amp; Clarity</span>
          <h2>Typography that respects your time.</h2>
          <p>
            Clean typography, instant search across every title, summary, topic, and line of prose,
            and thoughtful pacing designed to make long-form thinking feel effortless.
          </p>
        </article>
      </section>

      <section className="about-essay">
        <div className="about-essay__card">
          <h2>Why Pixel Pursuit exists</h2>
          <p>
            Most corners of the modern web optimize for noise: endless feeds, algorithmic
            hooks, tracking pixels, and interfaces that rush you onto the next click. Pixel
            Pursuit takes the opposite path. It exists so writing on software, philosophy,
            science, and everyday craft can breathe at human speed.
          </p>
          <p>
            Whether you are stopping by for five quiet minutes to read, leaving an honest
            anonymous response on a post, or requesting an author account to share essays
            of your own, you are warmly welcome here.
          </p>
        </div>
      </section>

      <footer className="about-page__footer">
        <p>Built by Akash Ramesh</p>
        <div className="about-page__links">
          <a href="https://akashramesh.in" target="_blank" rel="noopener noreferrer">
            Portfolio
          </a>
          <a href="https://github.com/akashramesh13" target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          <Link to="/">Read Essays</Link>
        </div>
      </footer>
    </div>
  );
};

export default About;
