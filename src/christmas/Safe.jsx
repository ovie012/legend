/* eslint-disable react/prop-types */
// The safety net round the parts that download on their own (him in 3D on Home, in the corner and on the 404, all year;
// the snow and tree, the card page and him on the card at Christmas): if one fails to load or breaks, its fallback shows
// and the rest of the page carries on. onFail tells the page.
import { Component } from 'react';
import { Link } from 'react-router-dom';

export default class Safe extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail?.(); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export const CardMissing = () => (
  <div className="xm-card-page">
    <div className="xm-card-form">
      <h1>The card is <span className="xm-accent">stuck in the snow</span></h1>
      <p>It did not finish loading. Check your connection and try again.</p>
      <div className="xm-actions">
        <button type="button" className="xm-btn xm-btn-go" onClick={() => window.location.reload()}>Try again</button>
        <Link to="/" className="xm-btn">Go to the homepage</Link>
      </div>
    </div>
  </div>
);
