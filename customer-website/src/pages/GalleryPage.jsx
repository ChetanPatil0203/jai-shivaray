import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, CalendarCheck2, X } from 'lucide-react';
import { GALLERY_ITEMS } from '../data/courtData';

const CATEGORIES = ['All', 'Indoor Court', 'Playing Area', 'Action Shots', 'Court Facilities'];

export default function GalleryPage() {
  const [category, setCategory] = useState('All');
  const [activePhoto, setActivePhoto] = useState(null);

  const filtered = useMemo(
    () =>
      category === 'All'
        ? GALLERY_ITEMS
        : GALLERY_ITEMS.filter((item) => item.category === category),
    [category],
  );

  return (
    <div>
      <section className="page-banner">
        <div className="container">
          <span
            className="pill-badge"
            style={{ background: 'rgba(229,30,42,0.22)', color: '#FFD6D9', marginBottom: 12 }}
          >
            <Camera size={14} />
            Court Photography
          </span>
          <h1>Court &amp; Facility Gallery</h1>
          <p>
            Explore our indoor wooden badminton court, stadium LED lighting, and live playing hall.
          </p>
        </div>
      </section>

      <section className="section-compact">
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 24 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`btn btn-sm ${category === cat ? 'btn-navy' : 'btn-outline'}`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <Link to="/book" className="btn btn-primary btn-sm">
              <CalendarCheck2 size={16} />
              Book This Court
            </Link>
          </div>

          <div className="grid-3">
            {filtered.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setActivePhoto(photo)}
                className="gallery-card"
                style={{ padding: 0, textAlign: 'left' }}
              >
                <img src={photo.src} alt={photo.title} loading="lazy" />
                <div className="gallery-caption">
                  <span
                    style={{
                      display: 'inline-block',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      color: '#FF9F43',
                      textTransform: 'uppercase',
                      marginBottom: 4,
                    }}
                  >
                    {photo.category}
                  </span>
                  <div style={{ fontWeight: 800, fontSize: '1.02rem' }}>{photo.title}</div>
                  <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.8)', marginTop: 4 }}>
                    {photo.description}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {activePhoto ? (
        <div
          onClick={() => setActivePhoto(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(11, 20, 40, 0.88)',
            zIndex: 250,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 860, width: '100%', background: '#0B1428', borderRadius: 18, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.14)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', color: '#FFFFFF' }}>
              <div>
                <div style={{ fontWeight: 800 }}>{activePhoto.title}</div>
                <div style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.72)' }}>
                  {activePhoto.description}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePhoto(null)}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  border: '1px solid rgba(255,255,255,0.2)',
                  background: 'rgba(255,255,255,0.1)',
                  color: '#FFFFFF',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                aria-label="Close lightbox"
              >
                <X size={18} />
              </button>
            </div>
            <img
              src={activePhoto.src}
              alt={activePhoto.title}
              style={{ width: '100%', maxHeight: '76vh', objectFit: 'contain', background: '#000' }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
