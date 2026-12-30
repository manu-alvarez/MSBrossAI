"use client";

import { useState, useMemo, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useSearch } from "@/hooks/useSearch";
import { useCompare } from "@/hooks/useCompare";
import { SearchBar } from "@/components/search/SearchBar";
import { BentoGrid } from "@/components/ui/BentoGrid";
import { LayerIndicator } from "@/components/ui/LayerIndicator";
import { ComparisonTable } from "@/components/compare/ComparisonTable";
import { AIVerdict } from "@/components/compare/AIVerdict";
import { CouponCard } from "@/components/ui/CouponCard";
import { SearchVerification } from "@/components/search/SearchVerification";
import { displayedTotal } from "@/lib/offer-evidence";
import { ownerLaunch } from "@/lib/owner-launch";

function ResultsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialQuery = searchParams.get("q") || "";
  const type = (searchParams.get("type") as "product" | "travel") || "product";
  const origin = searchParams.get("origin") || "";
  const dest = searchParams.get("dest") || "";
  const mode = (searchParams.get("mode") as "plane" | "train" | "car") || "plane";

  const {
    query,
    setQuery,
    results,
    isLoading,
    error,
    executeSearch,
    config,
  } = useSearch({
    initialQuery,
    type,
    origin,
    destination: dest,
    transportMode: mode,
  });

  const {
    selectedProducts,
    toggleProduct,
    clearSelection,
    compare,
    result: comparisonResult,
    isComparing,
    canCompare,
  } = useCompare();

  const [sortBy, setSortBy] = useState<"total" | "price">("price");
  const [depth,setDepth]=useState<"basic"|"advanced">("basic");
  const [consent,setConsent]=useState(false);
  const [token,setToken]=useState("");
  const [attempt,setAttempt]=useState(0);
  const [showComparison, setShowComparison] = useState(false);

  // Sort products
  const sortedProducts = useMemo(() => {
    if (!results?.products) return [];
    const sorted = [...results.products];
    switch (sortBy) {
      case "price":
        return sorted.sort((a, b) => a.price.current - b.price.current);
      case "total":
        return sorted.sort((a,b)=>(displayedTotal(a)??Infinity)-(displayedTotal(b)??Infinity)||a.price.current-b.price.current);
    }
  }, [results?.products, sortBy]);

  const selectedIds = useMemo(
    () => new Set(selectedProducts.map((p) => p.id)),
    [selectedProducts]
  );

  const handleSearch = async () => {
    if((!config.owner&&!token)||!consent||!config.enabled||isLoading||type!=="product")return;
    clearSelection();setShowComparison(false);
    const t=token;setToken("");
    router.replace(`/results?q=${encodeURIComponent(query)}`);
    await executeSearch(depth,t,consent);setAttempt(a=>a+1);
  };

  const handleCompare = () => {
    compare();
    setShowComparison(true);
  };

  return (
    <div className="min-h-screen pt-6 pb-20 px-4 md:px-8 max-w-7xl mx-auto">
      {/* Search Header */}
      <div className="mb-8">
        <SearchBar
          value={query}
          onChange={setQuery}
          onSearch={handleSearch}
          isLoading={isLoading}
        />
      </div>

      <section className="glass rounded-2xl p-4 mb-8 space-y-3">
        {config.enabled&&type==="product" ? <>
          {config.mode==="keyed-free"&&<p className="text-sm text-gold">Tavily Free · cuota compartida de la cuenta (hasta 1.000 créditos/mes), sin cargos ni recargas.</p>}
          {config.mode==="keyless-light"&&<p className="text-sm text-gold">Piloto personal gratuito de uso ligero · hasta 2 créditos/día, 10/mes; disponibilidad limitada.</p>}
          <div className="flex flex-wrap gap-3">
            <label><input type="radio" checked={depth==="basic"} onChange={()=>setDepth("basic")}/> Básica · 1 crédito</label>
            <label><input type="radio" checked={depth==="advanced"} onChange={()=>setDepth("advanced")}/> Profunda · 2 créditos</label>
          </div>
          <label className="block text-sm"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> Acepto enviar esta consulta de producto a Tavily. No incluyas datos personales.</label>
          {consent&&!config.owner&&<SearchVerification siteKey={config.siteKey} onToken={setToken} attempt={attempt}/>}
          <button type="button" disabled={(!config.owner&&!token)||!consent||isLoading||!query.trim()} onClick={handleSearch} className="rounded-xl bg-gold/20 px-4 py-2 text-gold disabled:opacity-40">{isLoading?"Buscando…":"Buscar ofertas"}</button>
          <p className="text-xs text-text-secondary">Solo precios EUR identificados en el texto de comercios; no confirmamos stock, envío ni precio de caja.</p>
        </>:<p role="status">El buscador automático no está disponible para esta consulta. No se han inventado ofertas.</p>}
        {!config.enabled&&ownerLaunch()&&<a href={ownerLaunch(query)||ownerLaunch()!} className="inline-flex rounded-xl bg-gold/15 border border-gold/30 px-5 py-3 text-gold font-semibold">Abrir esta búsqueda en acceso personal · Tailscale ↗</a>}
        <div className="flex flex-wrap gap-3 text-cyan text-sm">
          <a target="_blank" rel="noopener noreferrer" href={"https://www.google.com/search?"+new URLSearchParams({q:query,tbm:"shop"})}>Google Shopping ↗</a>
          <a target="_blank" rel="noopener noreferrer" href={"https://www.google.com/search?"+new URLSearchParams({q:query+" precio oferta"})}>Buscar en la web ↗</a>
          <a href="/app/elitescout/">Nueva búsqueda</a>
        </div>
      </section>
      {results&&<p className="text-sm mb-5 text-text-secondary">{results.products.length===0?"No se encontraron precios con evidencia suficiente. Consulta las fuentes externas.":"Precios observados en la fuente; el total se muestra solo si consta explícitamente. Los importes sin total no ganan una comparación de costes completos."}</p>}
      {/* Layer Status + Sort Controls */}
      {results && (
        <motion.div
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <div className="flex flex-wrap items-center gap-2">
            {results.layers.map((l) => (
              <LayerIndicator
                key={l.layer}
                layer={l.layer}
                status={l.status}
                resultCount={l.resultCount}
              />
            ))}
            <span className="text-[10px] text-text-muted ml-2">
              {results.totalResults} resultados · {(results.searchTime / 1000).toFixed(1)}s
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Sort */}
            <div className="flex items-center gap-1.5">
              {(["price","total"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSortBy(s)}
                  className={`text-[11px] px-2.5 py-1 rounded-lg transition-all ${
                    sortBy === s
                      ? "bg-gold/10 text-gold font-semibold"
                      : "text-text-muted hover:text-text-secondary"
                  }`}
                >
                  {{ price:"Precio",total:"Total conocido" }[s]}
                </button>
              ))}
            </div>

            {/* Compare button */}
            {canCompare && (
              <motion.button
                onClick={handleCompare}
                className="px-4 py-1.5 rounded-xl bg-cyan/10 text-cyan text-xs font-semibold hover:bg-cyan/20 transition-colors"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                whileTap={{ scale: 0.95 }}
              >
                Comparar ({selectedProducts.length})
              </motion.button>
            )}
            {selectedProducts.length > 0 && (
              <button
                onClick={clearSelection}
                className="text-[10px] text-text-muted hover:text-red-400 transition-colors"
              >
                Limpiar
              </button>
            )}
          </div>
        </motion.div>
      )}

      {/* Error */}
      {error && (
        <div className="glass rounded-xl p-4 mb-6 border-red-500/10">
          <p className="text-sm text-red-400">{error.message}</p>
        </div>
      )}

      {/* Comparison Panel */}
      {showComparison && comparisonResult && (
        <motion.div
          className="mb-8 space-y-4"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">
              Matriz Comparativa
            </h2>
            <button
              onClick={() => setShowComparison(false)}
              className="text-xs text-text-muted hover:text-foreground transition-colors"
            >
              Cerrar ✕
            </button>
          </div>
          <div className="glass rounded-2xl p-4 overflow-hidden">
            <ComparisonTable result={comparisonResult} />
          </div>
          <AIVerdict
            verdict={comparisonResult.aiVerdict}
            reasons={comparisonResult.winner.reasons}
            isLoading={isComparing}
          />
        </motion.div>
      )}

      {/* Loading comparison */}
      {isComparing && !comparisonResult && (
        <div className="mb-8">
          <AIVerdict verdict="" reasons={[]} isLoading />
        </div>
      )}

      {/* Coupons */}
      {results && results.coupons.length > 0 && (
        <motion.div
          className="mb-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <h2 className="text-xs font-semibold text-gold uppercase tracking-wider mb-3">
            🎟️ Cupones encontrados
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {results.coupons.map((c, i) => (
              <CouponCard key={`${c.code}-${i}`} coupon={c} />
            ))}
          </div>
        </motion.div>
      )}

      {/* Product Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 auto-rows-[340px]">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="skeleton h-full w-full rounded-[24px]" />
          ))}
        </div>
      ) : (
        <BentoGrid
          products={sortedProducts}
          selectedIds={selectedIds}
          onAnalyze={toggleProduct}
        />
      )}

      {/* Selection hint */}
      {results && results.products.length > 0 && selectedProducts.length === 0 && (
        <motion.p
          className="text-center text-[11px] text-text-muted mt-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
        >
          💡 Selecciona 2-4 productos para comparar sus importes
        </motion.p>
      )}
    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-gold/30 border-t-gold rounded-full animate-spin" />
        </div>
      }
    >
      <ResultsContent />
    </Suspense>
  );
}
