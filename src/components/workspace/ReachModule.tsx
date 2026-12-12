import React, { useEffect, useState } from 'react';
import { Globe2, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';

interface ReachReferral {
  id: number;
  screeningCentre: string;
  regionCode: string;
  languageCode: string;
  patientAlias: string;
  urgency: string;
  remoteReviewerStatus: string;
  offlineQueued: boolean;
  notes: string;
}

const PORTABLE_CAMERA_IMG = '/src/assets/images/portable_retinal_camera_1797099431309.jpg';

const REACH_TRANSLATIONS: Record<
  string,
  { label: string; title: string; subtitle: string; submit: string }
> = {
  en: {
    label: 'English',
    title: 'Field Clinic Screening Capture Queue',
    subtitle: 'Queue handheld retinal captures offline and sync for remote ophthalmologist triage.',
    submit: 'Submit Screening Referral',
  },
  id: {
    label: 'Bahasa Indonesia',
    title: 'Antrean Skrining Klinik Lapangan',
    subtitle: 'Simpan tangkapan retina saat luring dan sinkronkan untuk triase spesialis mata.',
    submit: 'Kirim Rujukan Skrining',
  },
  hi: {
    label: 'हिन्दी (Hindi)',
    title: 'फील्ड क्लिनिक स्क्रीनिंग कतार',
    subtitle: 'ऑफ़लाइन रेटिनल कैप्चर सहेजें और दूरस्थ नेत्र विशेषज्ञ समीक्षा के लिए सिंक करें।',
    submit: 'स्क्रीनिंग रेफरल भेजें',
  },
  es: {
    label: 'Español',
    title: 'Cola de Tamizaje en Clínica Rural',
    subtitle: 'Almacene capturas retinianas sin conexión y sincronice para revisión remota.',
    submit: 'Enviar Referencia de Tamizaje',
  },
};

export const ReachModule: React.FC = () => {
  const { apiFetch, user } = useAuth();
  const [referrals, setReferrals] = useState<ReachReferral[]>([]);
  const [lang, setLang] = useState('en');
  const [offlineSim, setOfflineSim] = useState(false);
  const [localOutbox, setLocalOutbox] = useState<
    Array<{
      screeningCentre: string;
      regionCode: string;
      languageCode: string;
      patientAlias: string;
      urgency: string;
      notes: string;
    }>
  >([]);

  const [form, setForm] = useState({
    screeningCentre: 'Coastal Outreach Clinic 04',
    regionCode: 'SEA-WEST',
    patientAlias: 'Outreach Case #425 (Synthetic)',
    urgency: 'priority',
    notes: '',
  });

  const isClinicianOrAdmin =
    user?.role === 'ophthalmologist' || user?.role === 'administrator';

  const loadReferrals = async () => {
    const res = await apiFetch('/api/reach/referrals');
    const data = await res.json();
    if (res.ok) setReferrals(data.referrals || []);
  };

  useEffect(() => {
    loadReferrals();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      languageCode: lang,
      offlineQueued: offlineSim,
    };
    if (offlineSim) {
      setLocalOutbox((prev) => [...prev, payload]);
      setForm((p) => ({ ...p, notes: '' }));
      return;
    }
    const res = await apiFetch('/api/reach/referrals', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setForm((p) => ({ ...p, notes: '' }));
      loadReferrals();
    }
  };

  const handleSyncOutbox = async () => {
    for (const item of localOutbox) {
      await apiFetch('/api/reach/referrals', {
        method: 'POST',
        body: JSON.stringify({ ...item, offlineQueued: false }),
      });
    }
    setLocalOutbox([]);
    setOfflineSim(false);
    loadReferrals();
  };

  const updateTriage = async (id: number, status: string) => {
    const res = await apiFetch(`/api/reach/referrals/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ remoteReviewerStatus: status, offlineQueued: false }),
    });
    if (res.ok) loadReferrals();
  };

  const t = REACH_TRANSLATIONS[lang] ?? REACH_TRANSLATIONS.en;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 mb-1">
            <Globe2 className="w-4 h-4" />
            <span>MODULE E · OCULYTICS REACH</span>
          </div>
          <h2 className="text-xl font-semibold text-white">{t.title}</h2>
          <p className="text-xs text-slate-400 mt-1">{t.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            aria-label="Reach interface language"
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
          >
            {Object.entries(REACH_TRANSLATIONS).map(([code, v]) => (
              <option key={code} value={code}>
                {v.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOfflineSim((o) => !o)}
            className={`px-3.5 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 ${
              offlineSim
                ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                : 'border-slate-700 bg-slate-950 text-teal-300'
            }`}
          >
            {offlineSim ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
            {offlineSim ? 'Offline Capture Active' : 'Clinic Online'}
          </button>
        </div>
      </div>

      {localOutbox.length > 0 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-200">
          <span>
            {localOutbox.length} field referral(s) staged in offline local queue awaiting
            connectivity sync.
          </span>
          <button
            type="button"
            onClick={handleSyncOutbox}
            className="px-3.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync Queued Captures Now
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-[#0b101d] overflow-hidden">
            <div className="aspect-[4/3] bg-black">
              <img
                src={PORTABLE_CAMERA_IMG}
                alt="Portable handheld retinal camera workflow"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 text-xs text-slate-400">
              Non-mydriatic portable fundus camera intake pathway for rural primary care
              clinics.
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6 space-y-3"
          >
            <h3 className="text-sm font-semibold text-white">Log Field Screening Referral</h3>
            <input
              type="text"
              required
              value={form.screeningCentre}
              onChange={(e) => setForm((p) => ({ ...p, screeningCentre: e.target.value }))}
              placeholder="Screening Centre"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={form.regionCode}
                onChange={(e) => setForm((p) => ({ ...p, regionCode: e.target.value }))}
                placeholder="Region Code"
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
              <select
                value={form.urgency}
                onChange={(e) => setForm((p) => ({ ...p, urgency: e.target.value }))}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                <option value="routine">Routine</option>
                <option value="priority">Priority</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <input
              type="text"
              required
              value={form.patientAlias}
              onChange={(e) => setForm((p) => ({ ...p, patientAlias: e.target.value }))}
              placeholder="Synthetic Patient Alias"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <textarea
              rows={3}
              required
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Acuity & handheld fundus screening summary..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs"
            >
              {offlineSim ? 'Stage in Offline Queue' : t.submit}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0b101d] p-6 space-y-4">
          <h3 className="text-sm font-semibold text-white">
            Remote Specialist Triage Queue ({referrals.length})
          </h3>
          <div className="space-y-3">
            {referrals.map((ref) => (
              <div
                key={ref.id}
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-white">
                    {ref.patientAlias} · {ref.screeningCentre}
                  </div>
                  <span className="font-mono text-[11px] text-cyan-300 uppercase">
                    {ref.urgency} · {ref.remoteReviewerStatus.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{ref.notes}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono text-slate-500">
                  <span>
                    Region: {ref.regionCode} · Lang: {ref.languageCode.toUpperCase()}
                    {ref.offlineQueued ? ' · Offline Synced' : ''}
                  </span>
                  {isClinicianOrAdmin && ref.remoteReviewerStatus !== 'triaged' && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => updateTriage(ref.id, 'in_review')}
                        className="px-2.5 py-1 rounded border border-slate-700 text-slate-300 hover:border-cyan-400"
                      >
                        Claim Review
                      </button>
                      <button
                        type="button"
                        onClick={() => updateTriage(ref.id, 'triaged')}
                        className="px-2.5 py-1 rounded bg-cyan-500/20 border border-cyan-500/40 text-cyan-300"
                      >
                        Mark Triaged
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
