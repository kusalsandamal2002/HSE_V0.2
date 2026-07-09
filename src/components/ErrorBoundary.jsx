import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error(`[ErrorBoundary] Crashed in page: ${this.props.pageName}`, error, errorInfo);
  }

  componentDidUpdate(prevProps) {
    if (prevProps.pageName !== this.props.pageName) {
      this.setState({ hasError: false, error: null });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="page-shell" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', textAlign: 'center' }}>
          <h2 style={{ color: 'var(--danger)', marginBottom: '10px' }}>This page could not be loaded: {this.props.pageName}</h2>
          <p style={{ color: 'var(--muted)', marginBottom: '20px' }}>An unexpected error occurred. Check the browser console for details.</p>
          <button className="primary-btn" onClick={this.props.onBack}>Back to Dashboard</button>
        </div>
      );
    }
    return this.props.children;
  }
}
