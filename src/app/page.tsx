// app/page.tsx
"use client";
import { useEffect, useState } from "react"; // Remove useMemo
import Image from "next/image";
import { Toaster, toast } from "react-hot-toast";
import { Heart, HeartOff, Menu, X, Star, Search } from "lucide-react"; // Remove Trash2

// ---------- Types ----------
type NasaImageItem = {
  links?: { href: string }[];
  data?: {
    nasa_id?: string;
    title: string;
    date_created?: string;
    description?: string;
    photographer?: string;
    keywords?: string[];
  }[];
};

// ---------- Constants ----------
const PLANETS = [
  "Mercury",
  "Venus",
  "Earth",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
];

const ACCENT_CLASSES = "bg-gradient-to-br from-fuchsia-600 via-violet-600 to-indigo-600";
const CARD_BG = "bg-white/5 backdrop-blur-md border border-white/10";

// Small util to get a stable key/id
function getNasaId(item: NasaImageItem) {
  return item?.data?.[0]?.nasa_id ?? item?.links?.[0]?.href ?? Math.random().toString(36);
}

export default function Home() {
  // Search & results
  const [query, setQuery] = useState<string>("");
  const [activeQuery, setActiveQuery] = useState<string>("");
  const [results, setResults] = useState<NasaImageItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Modal & UI
  const [selected, setSelected] = useState<NasaImageItem | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Favorites (persisted)
  const [favorites, setFavorites] = useState<NasaImageItem[]>([]);

  // ---------- Effects: Load/Save favorites ----------
  useEffect(() => {
    try {
      const raw = localStorage.getItem("nasa_favorites_v1");
      if (raw) setFavorites(JSON.parse(raw));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("nasa_favorites_v1", JSON.stringify(favorites));
    } catch {}
  }, [favorites]);

  // ---------- Fetch ----------
  const fetchImages = async (reset = false, nextPage?: number) => {
    const q = reset ? activeQuery : activeQuery; // keep same active query
    if (!q) return;
    setLoading(true);
    const pageToUse = nextPage ?? page;
    try {
      const res = await fetch(
        `https://images-api.nasa.gov/search?q=${encodeURIComponent(q)}&media_type=image&page=${pageToUse}`
      );
      const data = await res.json();
      const items: NasaImageItem[] = data?.collection?.items || [];

      if (reset) {
        setResults(items);
      } else {
        setResults((prev) => [...prev, ...items]);
      }

      if (!items.length) setHasMore(false);
    } catch (e) {
      toast.error("Failed to fetch images");
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Fetch when page changes (and we have an active query)
  useEffect(() => {
    if (!activeQuery) return;
    fetchImages(page === 1, page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  // Infinite scroll
  useEffect(() => {
    const onScroll = () => {
      const { scrollTop, offsetHeight } = document.documentElement;
      const { innerHeight } = window;
      if (innerHeight + scrollTop + 200 >= offsetHeight && !loading && hasMore) {
        setPage((p) => p + 1);
      }
    };
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, [loading, hasMore]);

  // ---------- Handlers ----------
  const submitSearch = () => {
    if (!query.trim()) return;
    setActiveQuery(query.trim());
    setPage(1);
    setHasMore(true);
    setResults([]);
    fetchImages(true, 1);
  };

  const runPlanetSearch = (planet: string) => {
    setQuery(planet);
    setActiveQuery(planet);
    setPage(1);
    setHasMore(true);
    setResults([]);
    fetchImages(true, 1);
  };

  const isFavorite = (item: NasaImageItem) => {
    const id = getNasaId(item);
    return favorites.some((f) => getNasaId(f) === id);
  };

  const toggleFavorite = (item: NasaImageItem) => {
    const id = getNasaId(item);
    const exists = favorites.some((f) => getNasaId(f) === id);
    if (exists) {
      setFavorites((prev) => prev.filter((f) => getNasaId(f) !== id));
      toast("Removed from favourites", { icon: "❌" });
    } else {
      setFavorites((prev) => [item, ...prev]);
      toast.success("Added to favourites");
    }
  };

  const removeFavorite = (id: string) => {
    setFavorites((prev) => prev.filter((f) => getNasaId(f) !== id));
    toast("Removed from favourites", { icon: "❌" });
  };

  // ---------- Render ----------
  return (
    <div className={`min-h-screen text-white flex ${ACCENT_CLASSES} bg-fixed bg-cover`}>
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-transparent via-black/40 to-black" />

      {/* Sidebar (Favorites) */}
      <aside
        className={`fixed top-0 left-0 h-full w-72 ${CARD_BG} z-40 transform transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-80"
        }`}
      >
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <h2 className="text-lg font-semibold">⭐ Favourites</h2>
          <button
            className="p-2 rounded hover:bg-white/10"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {favorites.length === 0 ? (
          <p className="p-4 text-sm text-white/70">No favourites yet</p>
        ) : (
          <div className="p-3 overflow-y-auto h-[calc(100%-56px)] space-y-3">
            {favorites.map((fav) => {
              const id = getNasaId(fav);
              const img = fav.links?.[0]?.href;
              const title = fav.data?.[0]?.title ?? "NASA image";
              return (
                <div key={id} className={`flex items-center gap-3 p-2 rounded-xl ${CARD_BG}`}>
                  {img && (
                    <Image
                      src={img}
                      alt={title}
                      width={56}
                      height={56}
                      className="w-14 h-14 object-cover rounded-lg"
                      unoptimized
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{title}</p>
                    <div className="mt-1 flex gap-2">
                      <button
                        className="text-xs px-2 py-1 rounded-md bg-white/10 hover:bg-white/15"
                        onClick={() => setSelected(fav)}
                      >
                        View
                      </button>
                      <button
                        className="text-xs px-2 py-1 rounded-md bg-white/10 hover:bg-white/15"
                        onClick={() => removeFavorite(id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </aside>

      {/* Main content */}
      <main className="relative z-10 flex-1 p-6 md:p-10 w-full ml-0 md:ml-0">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen((s) => !s)}
              className={`p-2 rounded-xl ${CARD_BG} hover:bg-white/10`}
              aria-label="Toggle sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
              🚀 NASA Image Explorer
            </h1>
          </div>

          {/* Search */}
          <div className={`hidden md:flex items-center gap-2 p-1 rounded-2xl ${CARD_BG}`}>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search images… e.g. Nebula, Apollo, Mars"
              className="bg-transparent outline-none px-3 py-2 w-80 placeholder:text-white/60"
              onKeyDown={(e) => e.key === "Enter" && submitSearch()}
            />
            <button
              onClick={submitSearch}
              className={`px-3 py-2 rounded-xl font-medium ${CARD_BG} hover:bg-white/15 flex items-center gap-2`}
            >
              <Search className="w-4 h-4" /> Search
            </button>
          </div>
        </div>

        {/* Mobile search */}
        <div className={`md:hidden mb-4 p-2 rounded-2xl ${CARD_BG} flex gap-2`}>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search images…"
            className="bg-transparent outline-none px-3 py-2 flex-1"
            onKeyDown={(e) => e.key === "Enter" && submitSearch()}
          />
          <button onClick={submitSearch} className={`px-3 py-2 rounded-xl ${CARD_BG}`}>
            <Search className="w-5 h-5" />
          </button>
        </div>

        {/* Planets quick filters */}
        <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
          {PLANETS.map((p) => (
            <button
              key={p}
              onClick={() => runPlanetSearch(p)}
              className={`px-4 py-2 rounded-full text-sm font-medium border border-white/15 backdrop-blur ${
                activeQuery === p ? "bg-white/20" : "bg-white/10 hover:bg-white/15"
              }`}
              title={`See images of ${p}`}
            >
              {p}
            </button>
          ))}
        </div>

        {/* Active query badge */}
        {activeQuery && (
          <div className={`inline-flex items-center gap-2 mb-4 px-3 py-1 rounded-full text-xs ${CARD_BG}`}>
            <span className="opacity-80">Showing results for</span>
            <span className="font-semibold">{activeQuery}</span>
            <button className="opacity-70 hover:opacity-100" onClick={() => setActiveQuery("")}>×</button>
          </div>
        )}

        {/* Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {results.map((item) => {
            const id = getNasaId(item);
            const image = item.links?.[0]?.href;
            const title = item.data?.[0]?.title ?? "NASA image";
            const fav = isFavorite(item);
            return (
              <article
                key={id}
                className={`group relative overflow-hidden rounded-2xl ${CARD_BG} hover:border-white/20 transition`}
              >
                {/* Image */}
                {image && (
                  <button onClick={() => setSelected(item)} className="block w-full">
                    <Image
                      src={image}
                      alt={title}
                      width={800}
                      height={450}
                      className="w-full h-56 object-cover"
                      unoptimized
                    />
                  </button>
                )}

                {/* Content */}
                <div className="p-4 flex items-center justify-between gap-3">
                  <h3 className="font-semibold leading-tight line-clamp-2 pr-2">{title}</h3>
                  <button
                    onClick={() => toggleFavorite(item)}
                    className={`p-2 rounded-lg hover:bg-white/10 transition ${fav ? "text-pink-400" : "text-white/80"}`}
                    aria-label={fav ? "Remove from favourites" : "Add to favourites"}
                    title={fav ? "Remove from favourites" : "Add to favourites"}
                  >
                    {fav ? <HeartOff className="w-5 h-5" /> : <Heart className="w-5 h-5" />}
                  </button>
                </div>
              </article>
            );
          })}
        </section>

        {/* Loading / No more */}
        {loading && <p className="text-center mt-6 opacity-80">Loading more…</p>}
        {!loading && !hasMore && (
          <p className="text-center mt-6 opacity-70">No more results.</p>
        )}
      </main>

      {/* Modal: Fullscreen */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`relative max-w-5xl w-full rounded-2xl ${CARD_BG} overflow-hidden`}> 
            <button
              className="absolute top-3 right-3 p-2 rounded-lg bg-black/40 hover:bg-black/60"
              onClick={() => setSelected(null)}
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Image */}
            {selected.links?.[0]?.href && (
              <Image
                src={selected.links[0].href}
                alt={selected.data?.[0]?.title ?? "NASA image"}
                width={1600}
                height={900}
                className="w-full max-h-[70vh] object-contain bg-black"
                unoptimized
              />
            )}

            {/* Text content */}
            <div className="p-5 space-y-2">
              <h2 className="text-xl md:text-2xl font-bold">
                {selected.data?.[0]?.title}
              </h2>
              <p className="text-sm opacity-80">
                {selected.data?.[0]?.date_created
                  ? new Date(selected.data[0].date_created!).toDateString()
                  : ""}
              </p>
              <p className="opacity-90 leading-relaxed">
                {selected.data?.[0]?.description || "No description available."}
              </p>

              {/* Modal actions */}
              <div className="pt-3 flex gap-2">
                <button
                  onClick={() => toggleFavorite(selected)}
                  className={`px-3 py-2 rounded-xl text-sm font-medium ${CARD_BG} hover:bg-white/15 flex items-center gap-2`}
                >
                  <Star className="w-4 h-4" />
                  {isFavorite(selected) ? "Remove from favourites" : "Add to favourites"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      

      {/* Toasts */}
      <Toaster position="bottom-center" />
    </div>
  );
}

// ---------- Notes ----------
// 1) This file expects TailwindCSS configured in your project.
// 2) We use unoptimized images because NASA hosts images on various domains.
//    If you want Next/Image optimization, add remotePatterns in next.config.js.
// 3) Install deps:  npm i react-hot-toast lucide-react
