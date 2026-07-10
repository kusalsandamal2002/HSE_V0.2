
import React from 'react';

const APP_VERSION = 'HSE V0.3.3';

const styles = {
  page: {
    minHeight: '100%',
    padding: '24px',
    background:
      'radial-gradient(circle at 12% 8%, rgba(32,216,210,.10), transparent 28%), linear-gradient(180deg,#eef4f8 0%,#e8eff5 100%)',
    boxSizing: 'border-box',
    color: '#0f1f33',
    fontFamily: 'Inter, Segoe UI, Arial, sans-serif'
  },
  shell: {
    maxWidth: '1080px',
    margin: '0 auto',
    display: 'grid',
    gap: '18px'
  },
  hero: {
    display: 'grid',
    gridTemplateColumns: '150px minmax(0,1fr)',
    gap: '20px',
    alignItems: 'center',
    padding: '24px',
    borderRadius: '22px',
    background: 'linear-gradient(135deg,#06192b 0%,#0a2940 58%,#0b726e 100%)',
    color: '#fff',
    boxShadow: '0 22px 55px rgba(12,34,56,.18)',
    overflow: 'hidden'
  },
  logoWrap: {
    height: '92px',
    borderRadius: '18px',
    background: '#fff',
    display: 'grid',
    placeItems: 'center',
    padding: '14px'
  },
  logo: {
    maxWidth: '100%',
    maxHeight: '100%',
    objectFit: 'contain'
  },
  eyebrow: {
    color: '#63f1e7',
    fontSize: '12px',
    fontWeight: 900,
    textTransform: 'uppercase',
    letterSpacing: '.12em'
  },
  title: {
    margin: '6px 0 8px',
    fontSize: 'clamp(28px,4vw,46px)',
    lineHeight: 1,
    letterSpacing: '-.04em'
  },
  subtitle: {
    margin: 0,
    color: '#d9e8f3',
    fontSize: '15px',
    lineHeight: 1.5
  },
  badgeRow: {
    marginTop: '14px',
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px'
  },
  badge: {
    padding: '7px 10px',
    borderRadius: '999px',
    background: 'rgba(255,255,255,.10)',
    border: '1px solid rgba(255,255,255,.16)',
    color: '#fff',
    fontSize: '12px',
    fontWeight: 800
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2,minmax(0,1fr))',
    gap: '18px'
  },
  card: {
    background: '#fff',
    border: '1px solid rgba(15,31,51,.08)',
    borderRadius: '18px',
    padding: '22px',
    boxShadow: '0 12px 32px rgba(32,53,75,.08)'
  },
  cardTitle: {
    margin: '0 0 16px',
    color: '#0a6070',
    fontSize: '16px',
    textTransform: 'uppercase',
    letterSpacing: '.04em'
  },
  row: {
    display: 'grid',
    gridTemplateColumns: '150px minmax(0,1fr)',
    gap: '14px',
    padding: '11px 0',
    borderBottom: '1px solid rgba(15,31,51,.08)'
  },
  label: {
    color: '#6b7c90',
    fontSize: '13px',
    fontWeight: 800
  },
  value: {
    color: '#10243a',
    fontSize: '14px',
    fontWeight: 800,
    overflowWrap: 'anywhere'
  },
  email: {
    color: '#087f8c',
    fontWeight: 900,
    textDecoration: 'none'
  },
  footer: {
    padding: '16px 20px',
    borderRadius: '15px',
    background: '#06192b',
    color: '#cfe2ef',
    display: 'flex',
    justifyContent: 'space-between',
    gap: '14px',
    flexWrap: 'wrap',
    fontSize: '13px'
  }
};

function DetailRow({ label, children, last = false }) {
  return (
    <div style={{ ...styles.row, ...(last ? { borderBottom: 'none' } : {}) }}>
      <div style={styles.label}>{label}</div>
      <div style={styles.value}>{children}</div>
    </div>
  );
}

export default function AboutPage() {
  return (
    <section style={styles.page}>
      <div style={styles.shell}>
        <header style={styles.hero}>
          <div style={styles.logoWrap}>
            <img
              src="/assets/laugfs-rubber-logo.webp"
              alt="LAUGFS Rubber"
              style={styles.logo}
            />
          </div>

          <div>
            <div style={styles.eyebrow}>About the System</div>
            <h1 style={styles.title}>HSE &amp; ESG Management System</h1>
            <p style={styles.subtitle}>
              Factory-focused performance, compliance and management decision-support
              application for LAUGFS Corporation (Rubber) Limited.
            </p>

            <div style={styles.badgeRow}>
              <span style={styles.badge}>{APP_VERSION}</span>
              <span style={styles.badge}>Desktop Application</span>
              <span style={styles.badge}>Development Year 2026</span>
            </div>
          </div>
        </header>

        <div style={styles.grid}>
          <article style={styles.card}>
            <h2 style={styles.cardTitle}>System Information</h2>
            <DetailRow label="Application">HSE &amp; ESG Management System</DetailRow>
            <DetailRow label="Version">{APP_VERSION}</DetailRow>
            <DetailRow label="Organization">
              LAUGFS Corporation (Rubber) Limited
            </DetailRow>
            <DetailRow label="Development Year" last>
              2026
            </DetailRow>
          </article>

          <article style={styles.card}>
            <h2 style={styles.cardTitle}>Developer &amp; Support</h2>
            <DetailRow label="Developed by">Mr. Leelarathne J.K.N.S</DetailRow>
            <DetailRow label="Role">
              Training Instrumentation and Automation Engineer
            </DetailRow>
            <DetailRow label="Support Email">
              <a href="mailto:kusal.sandamal@gmail.com" style={styles.email}>
                kusal.sandamal@gmail.com
              </a>
            </DetailRow>
            <DetailRow label="Copyright" last>
              © 2026
            </DetailRow>
          </article>
        </div>

        <footer style={styles.footer}>
          <span>LAUGFS Corporation (Rubber) Limited</span>
          <span>© 2026 · All rights reserved</span>
        </footer>
      </div>
    </section>
  );
}
