import React, { useState, useMemo, useEffect } from 'react';
import toolsData from './tools.json';

interface Tool { id: string; name: string; url: string; description: string; shortcut?: string; }
interface Category { id: string; name: string; icon: string; tools: Tool[]; }

const App: React.FC = () => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('moko_favorites') || '[]');
      return Array.isArray(saved) ? saved.filter((v): v is string => typeof v === 'string') : [];
    } catch { return []; }
  });
  
  useEffect(() => {
    try { localStorage.setItem('moko_favorites', JSON.stringify(favorites)); } catch { /* session-only */ }
  }, [favorites]);

  const toggleFavorite = (e: React.MouseEvent, name: string) => {
    e.preventDefault();
    setFavorites(prev => prev.includes(name) ? prev.filter(f => f !== name) : [...prev, name]);
  };

  const categories: Category[] = toolsData.categories;
  const allTools = categories.flatMap(c => c.tools.map(t => ({ ...t, category: c.name, icon: c.icon })));
  const categoryNames = ['All', 'Favorites', ...categories.map(c => c.name)];
  
  const filtered = useMemo(() => {
    const normalize=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const q = normalize(search.trim());
    return allTools.filter(t => {
      const matchCat = selectedCategory === 'All' ? true : selectedCategory === 'Favorites' ? favorites.includes(t.name) : t.category === selectedCategory;
      const matchSearch = normalize([t.name,t.description,t.category,t.shortcut||''].join(' ')).includes(q);
      return matchCat && matchSearch;
    });
  }, [allTools, search, selectedCategory, favorites]);

  return (
    <div style={{ minHeight: '100vh', background: '#030712', color: '#f8fafc', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '2rem' }}>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 900, background: 'linear-gradient(135deg, #14b8a6, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: '0.5rem' }}>
          🛠️ Moko-Tools
        </h1>
        <p style={{ color: '#a5b4ca', marginBottom: '2rem' }}>{allTools.length} herramientas en {categories.length} categorías · {filtered.length} visibles</p>
        
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
          <input type="text" placeholder="Buscar herramientas..." value={search} onChange={e => setSearch(e.target.value)}
            style={{ flex: 1, minWidth: 200, padding: '0.75rem 1rem', background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#fff', fontSize: '1rem' }} />
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {categoryNames.map(cat => (
              <button key={cat} onClick={() => setSelectedCategory(cat)}
                style={{ padding: '0.5rem 1rem', background: selectedCategory === cat ? '#14b8a6' : 'rgba(255,255,255,0.05)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 100, color: '#fff', cursor: 'pointer', fontSize: '0.85rem' }}>
                {cat === 'Favorites' ? '⭐ Favoritos' : cat}
              </button>
            ))}
          </div>
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '1rem' }}>
          {filtered.map((tool, i) => {
            const isFav = favorites.includes(tool.name);
            return (
            <div key={tool.id || i} className="portal-card" style={{position:"relative"}}>
                          <button aria-pressed={isFav} aria-label={isFav ? "Quitar de favoritos" : "Añadir a favoritos"} onClick={(e) => toggleFavorite(e, tool.name)} style={{ zIndex: 2, position: 'absolute', top: '1.2rem', right: '1.2rem', background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', opacity: isFav ? 1 : 0.3, transition: 'all 0.2s' }} title="Favorito">
                 {isFav ? '⭐' : '☆'}
              </button>
            <a href={tool.url} target="_blank" rel="noopener noreferrer" className="portal-card-inner"
              style={{ display: 'block', padding: '1.5rem', textDecoration: 'none', color: '#f8fafc', transition: 'all 0.3s' }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; }}
              onMouseLeave={e => { e.currentTarget.style.transform = ''; }}>
              <h3 style={{ margin: '0 0 0.5rem', fontWeight: 700, paddingRight: '2rem' }}>{tool.icon} {tool.name}</h3>
              <p style={{ margin: '0 0 0.75rem', color: '#a5b4ca', fontSize: '0.9rem', lineHeight: 1.5 }}>{tool.description}</p>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ padding: '0.2rem 0.6rem', background: 'rgba(20,184,166,0.1)', borderRadius: 100, fontSize: '0.75rem', color: '#14b8a6' }}>{tool.category}</span>
                {tool.shortcut && <span style={{ padding: '0.2rem 0.6rem', background: 'rgba(255,255,255,0.05)', borderRadius: 100, fontSize: '0.75rem', color: '#a5b4ca' }}>{tool.shortcut}</span>}
              </div>
            </a>
            </div>
          )})}
        </div>
        {filtered.length === 0 && <p style={{ textAlign: 'center', color: '#a5b4ca', padding: '4rem' }}>No se encontraron herramientas</p>}
        <p style={{color:"#a5b4ca",fontSize:".85rem",marginTop:24}}>Enlaces revisados por formato el 29/12/2026; disponibilidad, cuotas y acceso corresponden a cada proveedor y pueden cambiar.</p>
      </div>
    </div>
  );
};

export default App;
