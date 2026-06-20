import React, { useState, useEffect, useMemo } from 'react';
import { Plus, X, ChevronLeft, TrendingUp, TrendingDown, Clock, Trash2, Search } from 'lucide-react';

const STORAGE_KEY = 'efsun-veresiye-musteriler';

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function formatTL(n) {
  return n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺';
}

function formatTarih(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function gecenZaman(iso) {
  const ms = Date.now() - new Date(iso).getTime();
  const gun = Math.floor(ms / (1000 * 60 * 60 * 24));
  if (gun <= 0) return 'bugün';
  if (gun === 1) return '1 gündür';
  if (gun < 30) return `${gun} gündür`;
  const ay = Math.floor(gun / 30);
  if (ay < 12) return `${ay} aydır`;
  const yil = Math.floor(ay / 12);
  return `${yil} yıldır`;
}

function veriOku() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    console.error('Veri okunamadı', e);
    return [];
  }
}

function veriYaz(musteriler) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(musteriler));
  } catch (e) {
    console.error('Veri yazılamadı', e);
  }
}

export default function App() {
  const [musteriler, setMusteriler] = useState(() => veriOku());
  const [secili, setSecili] = useState(null);
  const [yeniMusteriAcik, setYeniMusteriAcik] = useState(false);
  const [yeniIslemAcik, setYeniIslemAcik] = useState(false);
  const [arama, setArama] = useState('');
  const [silOnay, setSilOnay] = useState(null);

  useEffect(() => {
    veriYaz(musteriler);
  }, [musteriler]);

  const musteriBakiye = (m) => {
    return m.islemler.reduce((acc, i) => acc + (i.tur === 'borc' ? i.tutar : -i.tutar), 0);
  };

  const musteriIlkTarih = (m) => {
    if (m.islemler.length === 0) return m.olusturma;
    return m.islemler.reduce((min, i) => (i.tarih < min ? i.tarih : min), m.islemler[0].tarih);
  };

  const toplamBakiye = useMemo(() => {
    return musteriler.reduce((acc, m) => acc + musteriBakiye(m), 0);
  }, [musteriler]);

  const siraliMusteriler = useMemo(() => {
    let liste = [...musteriler];
    if (arama.trim()) {
      liste = liste.filter((m) => m.ad.toLocaleLowerCase('tr').includes(arama.toLocaleLowerCase('tr')));
    }
    return liste.sort((a, b) => musteriBakiye(b) - musteriBakiye(a));
  }, [musteriler, arama]);

  const musteriEkle = (ad, telefon) => {
    const yeni = {
      id: uid(),
      ad: ad.trim(),
      telefon: telefon.trim(),
      olusturma: new Date().toISOString(),
      islemler: [],
    };
    setMusteriler((prev) => [...prev, yeni]);
    setYeniMusteriAcik(false);
    setSecili(yeni.id);
  };

  const musteriSil = (id) => {
    setMusteriler((prev) => prev.filter((m) => m.id !== id));
    setSecili(null);
    setSilOnay(null);
  };

  const islemEkle = (musteriId, tur, tutar, not) => {
    setMusteriler((prev) =>
      prev.map((m) => {
        if (m.id !== musteriId) return m;
        return {
          ...m,
          islemler: [
            ...m.islemler,
            { id: uid(), tur, tutar: parseFloat(tutar), not: not.trim(), tarih: new Date().toISOString() },
          ],
        };
      })
    );
    setYeniIslemAcik(false);
  };

  const islemSil = (musteriId, islemId) => {
    setMusteriler((prev) =>
      prev.map((m) => {
        if (m.id !== musteriId) return m;
        return { ...m, islemler: m.islemler.filter((i) => i.id !== islemId) };
      })
    );
  };

  const musteri = musteriler.find((m) => m.id === secili);

  return (
    <div className="h-screen bg-[#FFF8F0] flex flex-col overflow-hidden relative">
      {!musteri ? (
        <ListeEkrani
          musteriler={siraliMusteriler}
          toplamBakiye={toplamBakiye}
          arama={arama}
          setArama={setArama}
          musteriBakiye={musteriBakiye}
          musteriIlkTarih={musteriIlkTarih}
          onSec={setSecili}
          onYeniMusteri={() => setYeniMusteriAcik(true)}
        />
      ) : (
        <DetayEkrani
          musteri={musteri}
          bakiye={musteriBakiye(musteri)}
          onGeri={() => setSecili(null)}
          onYeniIslem={() => setYeniIslemAcik(true)}
          onIslemSil={(islemId) => islemSil(musteri.id, islemId)}
          onMusteriSil={() => setSilOnay(musteri.id)}
        />
      )}

      {yeniMusteriAcik && (
        <YeniMusteriModal onKapat={() => setYeniMusteriAcik(false)} onKaydet={musteriEkle} />
      )}

      {yeniIslemAcik && musteri && (
        <YeniIslemModal
          musteriAdi={musteri.ad}
          onKapat={() => setYeniIslemAcik(false)}
          onKaydet={(tur, tutar, not) => islemEkle(musteri.id, tur, tutar, not)}
        />
      )}

      {silOnay && (
        <SilOnayModal
          ad={musteriler.find((m) => m.id === silOnay)?.ad}
          onVazgec={() => setSilOnay(null)}
          onSil={() => musteriSil(silOnay)}
        />
      )}
    </div>
  );
}

function ListeEkrani({ musteriler, toplamBakiye, arama, setArama, musteriBakiye, musteriIlkTarih, onSec, onYeniMusteri }) {
  return (
    <div className="flex-1 flex flex-col max-w-md w-full mx-auto relative overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#EA580C] to-[#C2410C] px-5 pt-8 pb-7 rounded-b-[28px] shadow-lg shadow-orange-900/20 relative overflow-hidden shrink-0">
        <div className="absolute -right-6 -top-10 w-40 h-40 rounded-full bg-white/10" />
        <div className="absolute -right-2 top-16 w-20 h-20 rounded-full bg-white/10" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center text-lg">🏪</div>
            <h1 className="text-white font-extrabold text-xl tracking-tight">Efsun Market</h1>
          </div>
          <p className="text-orange-100 text-sm mb-5">Veresiye Defteri</p>

          <div className="bg-white/15 rounded-2xl px-4 py-3 backdrop-blur-sm border border-white/20">
            <p className="text-orange-100 text-xs font-medium mb-0.5">Toplam Alacak</p>
            <p className="text-white font-extrabold text-3xl tracking-tight font-hand">{formatTL(toplamBakiye)}</p>
            <p className="text-orange-100 text-xs mt-1">{musteriler.length} müşteri kayıtlı</p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="px-5 -mt-3 mb-2 shrink-0">
        <div className="bg-white rounded-xl shadow-md shadow-orange-900/5 flex items-center px-3 py-2.5 border border-orange-100">
          <Search size={17} className="text-orange-300 shrink-0" />
          <input
            value={arama}
            onChange={(e) => setArama(e.target.value)}
            placeholder="Müşteri ara..."
            className="ml-2 w-full text-sm outline-none placeholder:text-stone-400 text-stone-700 bg-transparent"
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-5 pb-24 pt-2">
        {musteriler.length === 0 ? (
          <div className="text-center mt-16 px-6">
            <div className="text-5xl mb-3">📒</div>
            <p className="text-stone-500 text-sm leading-relaxed">
              Henüz müşteri kaydı yok.<br />Aşağıdaki düğmeyle ilk müşterini ekle.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {musteriler.map((m) => {
              const bakiye = musteriBakiye(m);
              const ilk = musteriIlkTarih(m);
              return (
                <button
                  key={m.id}
                  onClick={() => onSec(m.id)}
                  className="w-full bg-white rounded-2xl px-4 py-3.5 flex items-center justify-between shadow-sm border border-orange-100/80 active:scale-[0.98] transition-transform text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center font-bold text-base shrink-0">
                      {m.ad.charAt(0).toLocaleUpperCase('tr')}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-stone-800 truncate">{m.ad}</p>
                      <p className="text-xs text-stone-400 flex items-center gap-1 mt-0.5">
                        <Clock size={11} />
                        {bakiye !== 0 ? `${gecenZaman(ilk)} borçlu` : 'borcu yok'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-2">
                    <p className={`font-bold text-base font-hand text-lg ${bakiye > 0 ? 'text-orange-600' : bakiye < 0 ? 'text-emerald-600' : 'text-stone-400'}`}>
                      {bakiye === 0 ? '—' : formatTL(Math.abs(bakiye))}
                    </p>
                    {bakiye < 0 && <p className="text-[10px] text-emerald-500 font-medium">alacaklı</p>}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <button
        onClick={onYeniMusteri}
        className="absolute bottom-6 right-6 w-14 h-14 rounded-full bg-orange-600 text-white shadow-xl shadow-orange-900/30 flex items-center justify-center active:scale-95 transition-transform"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        <Plus size={26} />
      </button>
    </div>
  );
}

function DetayEkrani({ musteri, bakiye, onGeri, onYeniIslem, onIslemSil, onMusteriSil }) {
  const islemlerSirali = [...musteri.islemler].sort((a, b) => new Date(b.tarih) - new Date(a.tarih));

  return (
    <div className="flex-1 flex flex-col max-w-md w-full mx-auto relative overflow-hidden">
      <div className="bg-gradient-to-br from-[#EA580C] to-[#C2410C] px-5 pt-8 pb-6 rounded-b-[28px] shadow-lg shadow-orange-900/20 shrink-0">
        <div className="flex items-center justify-between mb-4">
          <button onClick={onGeri} className="text-white/90 flex items-center gap-1 text-sm font-medium active:opacity-60">
            <ChevronLeft size={20} /> Geri
          </button>
          <button onClick={onMusteriSil} className="text-white/70 active:opacity-60">
            <Trash2 size={18} />
          </button>
        </div>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-full bg-white/20 text-white flex items-center justify-center font-bold text-lg shrink-0">
            {musteri.ad.charAt(0).toLocaleUpperCase('tr')}
          </div>
          <div>
            <h2 className="text-white font-bold text-lg">{musteri.ad}</h2>
            {musteri.telefon && <p className="text-orange-100 text-xs">{musteri.telefon}</p>}
          </div>
        </div>
        <div className="bg-white/15 rounded-2xl px-4 py-3 backdrop-blur-sm border border-white/20">
          <p className="text-orange-100 text-xs font-medium mb-0.5">
            {bakiye > 0 ? 'Toplam Borç' : bakiye < 0 ? 'Alacaklı' : 'Bakiye'}
          </p>
          <p className="text-white font-extrabold text-3xl font-hand">{formatTL(Math.abs(bakiye))}</p>
          {musteri.islemler.length > 0 && (
            <p className="text-orange-100 text-xs mt-1">
              ilk kayıt: {formatTarih(musteri.islemler.reduce((min, i) => (i.tarih < min ? i.tarih : min), musteri.islemler[0].tarih))}
            </p>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pb-24 pt-4">
        <p className="text-stone-400 text-xs font-semibold uppercase tracking-wide mb-2 px-1">İşlem Geçmişi</p>
        {islemlerSirali.length === 0 ? (
          <div className="text-center mt-12 text-stone-400 text-sm">Henüz işlem yok.</div>
        ) : (
          <div className="space-y-2 paper-texture rounded-2xl p-1">
            {islemlerSirali.map((i) => (
              <div
                key={i.id}
                className="bg-white rounded-xl px-4 py-3 flex items-center justify-between shadow-sm border border-orange-100/70 group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      i.tur === 'borc' ? 'bg-orange-100 text-orange-600' : 'bg-emerald-100 text-emerald-600'
                    }`}
                  >
                    {i.tur === 'borc' ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-stone-700 truncate">
                      {i.not || (i.tur === 'borc' ? 'Veresiye' : 'Ödeme')}
                    </p>
                    <p className="text-[11px] text-stone-400">{formatTarih(i.tarih)} · {gecenZaman(i.tarih)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <p className={`font-bold text-sm font-hand text-base ${i.tur === 'borc' ? 'text-orange-600' : 'text-emerald-600'}`}>
                    {i.tur === 'borc' ? '+' : '-'}{formatTL(i.tutar)}
                  </p>
                  <button
                    onClick={() => onIslemSil(i.id)}
                    className="opacity-0 group-hover:opacity-100 text-stone-300 hover:text-red-500 transition-opacity"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div
        className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-[#FFF8F0] via-[#FFF8F0] to-transparent pt-8"
        style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      >
        <button
          onClick={onYeniIslem}
          className="w-full bg-orange-600 text-white font-semibold py-3.5 rounded-2xl shadow-lg shadow-orange-900/20 flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
        >
          <Plus size={18} /> Yeni İşlem Ekle
        </button>
      </div>
    </div>
  );
}

function YeniMusteriModal({ onKapat, onKaydet }) {
  const [ad, setAd] = useState('');
  const [telefon, setTelefon] = useState('');

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end justify-center z-50">
      <div className="bg-[#FFF8F0] w-full max-w-md rounded-t-3xl p-5 pb-7" style={{ paddingBottom: 'max(1.75rem, env(safe-area-inset-bottom))' }}>
        <div className="w-10 h-1.5 bg-orange-200 rounded-full mx-auto mb-5" />
        <h3 className="font-bold text-stone-800 text-lg mb-4">Yeni Müşteri</h3>
        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-stone-500 mb-1 block">Ad Soyad</label>
            <input
              autoFocus
              value={ad}
              onChange={(e) => setAd(e.target.value)}
              placeholder="Örn: Ahmet Yılmaz"
              className="w-full bg-white rounded-xl px-4 py-3 text-sm outline-none border border-orange-200 focus:border-orange-400 text-stone-700"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-stone-500 mb-1 block">Telefon (isteğe bağlı)</label>
            <input
              value={telefon}
              onChange={(e) => setTelefon(e.target.value)}
              placeholder="0532 ..."
              className="w-full bg-white rounded-xl px-4 py-3 text-sm outline-none border border-orange-200 focus:border-orange-400 text-stone-700"
            />
          </div>
        </div>
        <div className="flex gap-2 mt-5">
          <button onClick={onKapat} className="flex-1 bg-orange-100 text-orange-700 font-semibold py-3 rounded-xl active:scale-[0.98] transition-transform">
            Vazgeç
          </button>
          <button
            onClick={() => ad.trim() && onKaydet(ad, telefon)}
            disabled={!ad.trim()}
            className="flex-1 bg-orange-600 text-white font-semibold py-3 rounded-xl disabled:opacity-40 active:scale-[0.98] transition-transform"
          >
            Kaydet
          </button>
        </div>
      </div>
    </div>
  );
}

function YeniIslemModal({ musteriAdi, onKapat, onKaydet }) {
  const [tur, setTur] = useState('borc');
  const [tutar, setTutar] = useState('');
  const [not, setNot] = useState('');

  const gecerli = tutar && parseFloat(tutar) > 0;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end justify-center z-50">
      <div className="bg-[#FFF8F0] w-full max-w-md rounded-t-3xl p-5 pb-7" style={{ paddingBottom: 'max(1.75rem, env(safe-area-inset-bottom))' }}>
        <div className="w-10 h-1.5 bg-orange-200 rounded-full mx-auto mb-5" />
        <h3 className="font-bold text-stone-800 text-lg mb-1">Yeni İşlem</h3>
        <p className="text-stone-400 text-xs mb-4">{musteriAdi}</p>

        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setTur('borc')}
            className={`flex-1 py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-1.5 transition-colors ${
              tur === 'borc' ? 'bg-orange-600 text-white' : 'bg-white text-stone-400 border border-orange-100'
            }`}
          >
            <TrendingUp size={15} /> Veresiye Verildi
          </button>
          <button
            onClick={() => setTur('odeme')}
            className={`flex-1 py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-1.5 transition-colors ${
              tur === 'odeme' ? 'bg-emerald-600 text-white' : 'bg-white text-stone-400 border border-orange-100'
            }`}
          >
            <TrendingDown size={15} /> Ödeme Alındı
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-stone-500 mb-1 block">Tutar (₺)</label>
            <input
              autoFocus
              type="number"
              inputMode="decimal"
              value={tutar}
              onChange={(e) => setTutar(e.target.value)}
              placeholder="0.00"
              className="w-full bg-white rounded-xl px-4 py-3 text-lg font-hand outline-none border border-orange-200 focus:border-orange-400 text-stone-700"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-stone-500 mb-1 block">Not (isteğe bağlı)</label>
            <input
              value={not}
              onChange={(e) => setNot(e.target.value)}
              placeholder="Örn: ekmek, süt, yağ..."
              className="w-full bg-white rounded-xl px-4 py-3 text-sm outline-none border border-orange-200 focus:border-orange-400 text-stone-700"
            />
          </div>
        </div>

        <div className="flex gap-2 mt-5">
          <button onClick={onKapat} className="flex-1 bg-orange-100 text-orange-700 font-semibold py-3 rounded-xl active:scale-[0.98] transition-transform">
            Vazgeç
          </button>
          <button
            onClick={() => gecerli && onKaydet(tur, tutar, not)}
            disabled={!gecerli}
            className="flex-1 bg-orange-600 text-white font-semibold py-3 rounded-xl disabled:opacity-40 active:scale-[0.98] transition-transform"
          >
            Kaydet
          </button>
        </div>
      </div>
    </div>
  );
}

function SilOnayModal({ ad, onVazgec, onSil }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-6">
      <div className="bg-white rounded-2xl p-5 w-full max-w-sm">
        <h3 className="font-bold text-stone-800 mb-1">Müşteriyi Sil</h3>
        <p className="text-sm text-stone-500 mb-4">
          <span className="font-semibold">{ad}</span> isimli müşteriyi ve tüm işlem geçmişini silmek istediğine emin misin? Bu işlem geri alınamaz.
        </p>
        <div className="flex gap-2">
          <button onClick={onVazgec} className="flex-1 bg-stone-100 text-stone-600 font-semibold py-2.5 rounded-xl">
            Vazgeç
          </button>
          <button onClick={onSil} className="flex-1 bg-red-500 text-white font-semibold py-2.5 rounded-xl">
            Sil
          </button>
        </div>
      </div>
    </div>
  );
}
