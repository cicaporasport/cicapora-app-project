'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib//supabase';

type TrainingSession = {
  id: number;
  NamaAtlet: string;
  Tanggal: string;
  JenisSesi: string;
  Lokasi: string;
  Durasi: string;
  Grade: string;
  AttemptsSends: string;
  FokusTeknik: string;
  StrengthTraining: string;
  EnergyLevel: string;
  Fatigue: string;
  Catatan: string;
  Kekuatan: string;
  DayaTahan: string;
  DayaLedak: string;
  Kecepatan: string;
  Kelentukan: string;
  Keseimbangan: string;
  Koordinasi: string;
  Ketepatan: string;
  Prestasi: string;
};

type PrestasiAtlet = {
  id: number;
  NamaAtlet: string;
  JenisKejuaraan: string;
  katagori: string;
  Tanggal: string;
  Lokasi: string;
  Medali: string;
};

type ClimbingTrainingWeek = {
  minggu: number;
  grade: string;
  gradeNumeric: number;
  sesiTotal: number;
  sesiClimbing: number;
  sesiStrength: number;
  sesiEnduranceMobility: number;
  volumeClimbing: number;
  sends: number;
  fingerHang20mm: number;
  weightedPullupKg: number;
  corePlankSec: number;
  enduranceArcMin: number;
};

export default function CoachPage() {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [atletList, setAtletList] = useState<string[]>([]);
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [prestasiList, setPrestasiList] = useState<PrestasiAtlet[]>([]);

  const [selectedAtlet, setSelectedAtlet] = useState('');
  const [activeTab, setActiveTab] = useState('program');

  const [formSession, setFormSession] = useState({
    Tanggal: '', JenisSesi: '', Lokasi: '', Durasi: '', Grade: '', AttemptsSends: '',
    FokusTeknik: '', StrengthTraining: '', EnergyLevel: '', Fatigue: '', Catatan: '',
    Kekuatan: '', DayaTahan: '', DayaLedak: '', Kecepatan: '', Kelentukan: '',
    Keseimbangan: '', Koordinasi: '', Ketepatan: '', Prestasi: ''
  });

  const [formPrestasi, setFormPrestasi] = useState({
    NamaAtlet: '', JenisKejuaraan: '', katagori: '', Tanggal: '', Lokasi: '', Medali: ''
  });
  
  const [selectedAthleteForCert, setSelectedAthleteForCert] = useState('');
  const [certificateName, setCertificateName] = useState('');
  const [certificateFile, setCertificateFile] = useState<File | null>(null);

  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const [climbingForm, setClimbingForm] = useState<Partial<ClimbingTrainingWeek>>({
    minggu: 1, grade: "6b", gradeNumeric: 6.5, sesiTotal: 0, sesiClimbing: 0,
    sesiStrength: 0, sesiEnduranceMobility: 0, volumeClimbing: 0, sends: 0,
    fingerHang20mm: 0, weightedPullupKg: 0, corePlankSec: 0, enduranceArcMin: 0,
  });
  const [climbingData, setClimbingData] = useState<Record<string, ClimbingTrainingWeek[]>>({});

  const [upcomingForm, setUpcomingForm] = useState({
    Tanggal: '', JenisSesi: '', Lokasi: '', Catatan: ''
  });
  const [upcomingTrainings, setUpcomingTrainings] = useState<any[]>([]);

  // Speed
  const [performanceLogs, setPerformanceLogs] = useState<any[]>([]);
  const [speedDate, setSpeedDate] = useState('');
  const [climbTimes, setClimbTimes] = useState<string[]>(['']);
  const [speedNotes, setSpeedNotes] = useState('');
  const [speedLoading, setSpeedLoading] = useState(false);

  const fetchAllData = async () => {
  const { data: atletData } = await supabase.from('atlets').select('Nama');
  if (atletData) setAtletList(atletData.map((a: any) => a.Nama));

  const { data: sessionsData } = await supabase.from('coach_sessions').select('*');
  if (sessionsData) setSessions(sessionsData);

  const { data: prestasiData } = await supabase.from('prestasi_atlet').select('*');
  if (prestasiData) setPrestasiList(prestasiData);

  // Tambahan: Ambil data dari performance_logs
  const { data: logsData } = await supabase
    .from('performance_logs')
    .select('*')
    .order('session_date', { ascending: false });
  if (logsData) setPerformanceLogs(logsData);

  const { data: climbingRaw } = await supabase.from('climbing_progress').select('*');
  if (climbingRaw) {
    const grouped: Record<string, ClimbingTrainingWeek[]> = {};
    climbingRaw.forEach((item: any) => {
      const name = item.athlete_name;
      if (!grouped[name]) grouped[name] = [];
      grouped[name].push(item);
    });
    setClimbingData(grouped);
  }
};
  useEffect(() => {
  const savedLogin = localStorage.getItem('coachLoggedIn');
  if (savedLogin === 'true') setIsLoggedIn(true);

  // Jalankan penghapusan data lama, lalu refresh data
  const init = async () => {
    await deleteOldData();
    await fetchAllData();
  };

  init();
}, []);

  useEffect(() => {
    if (selectedAtlet) {
      fetchUpcomingTrainings();
    } else {
      setUpcomingTrainings([]);
    }
  }, [selectedAtlet]);

  const fetchUpcomingTrainings = async () => {
    if (!selectedAtlet) return;
    const { data } = await supabase
      .from('upcoming_training')
      .select('*')
      .eq('athlete_name', selectedAtlet)
      .order('tanggal', { ascending: true });
    if (data) setUpcomingTrainings(data);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { data, error } = await supabase
      .from('coach')
      .select('*')
      .eq('username', username.trim())
      .eq('password', password.trim())
      .single();

    if (error || !data) {
      setError('Username atau password salah!');
    } else {
      setIsLoggedIn(true);
      localStorage.setItem('coachLoggedIn', 'true');
    }
    setLoading(false);
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    localStorage.removeItem('coachLoggedIn');
    router.push('/');
  };

  const handleUploadCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAthleteForCert || !certificateName || !certificateFile) {
      return alert('Harap lengkapi semua data!');
    }
    if (certificateFile.size > 2 * 1024 * 1024) {
      return alert('Ukuran file maksimal 2MB!');
    }

    try {
      const fileExt = certificateFile.name.split('.').pop();
      const fileName = `${selectedAthleteForCert}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('certificates')
        .upload(fileName, certificateFile);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('certificates')
        .getPublicUrl(fileName);

      const { error: insertError } = await supabase
        .from('certificates')
        .insert([{
          athlete_name: selectedAthleteForCert,
          certificate_name: certificateName,
          file_url: urlData.publicUrl,
          uploaded_by: 'Pelatih'
        }]);

      if (insertError) throw insertError;

      alert(`Sertifikat "${certificateName}" berhasil di-upload!`);
      setSelectedAthleteForCert('');
      setCertificateName('');
      setCertificateFile(null);
    } catch (err: any) {
      alert('Gagal upload: ' + err.message);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) setCertificateFile(e.target.files[0]);
  };
    const deleteOldData = async () => {
  try {
    const twoMonthsAgo = new Date();
    twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);
    const cutoffDate = twoMonthsAgo.toISOString().split('T')[0]; // format: YYYY-MM-DD

    console.log('Menghapus data sebelum:', cutoffDate);

    // Hapus dari coach_sessions
    const { error: sessionError } = await supabase
      .from('coach_sessions')
      .delete()
      .lt('Tanggal', cutoffDate);

    // Hapus dari performance_logs
    const { error: logError } = await supabase
      .from('performance_logs')
      .delete()
      .lt('session_date', cutoffDate);

    if (sessionError) console.error('Error hapus coach_sessions:', sessionError);
    if (logError) console.error('Error hapus performance_logs:', logError);

    if (!sessionError && !logError) {
      console.log('Data lebih dari 2 bulan berhasil dihapus');
    }
  } catch (err) {
    console.error('Gagal menjalankan deleteOldData:', err);
  }
};

  const saveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAtlet) return alert('Pilih Atlet terlebih dahulu!');

    const newSession = { ...formSession, NamaAtlet: selectedAtlet };

    const { error } = await supabase.from('coach_sessions').insert([newSession]);

    if (error) {
      alert('Gagal simpan: ' + error.message);
    } else {
      alert('Program latihan berhasil disimpan!');
      setFormSession({
        Tanggal: '', JenisSesi: '', Lokasi: '', Durasi: '', Grade: '', AttemptsSends: '',
        FokusTeknik: '', StrengthTraining: '', EnergyLevel: '', Fatigue: '', Catatan: '',
        Kekuatan: '', DayaTahan: '', DayaLedak: '', Kecepatan: '', Kelentukan: '',
        Keseimbangan: '', Koordinasi: '', Ketepatan: '', Prestasi: ''
      });
      fetchAllData();
    }
  };

  const addClimbTime = () => setClimbTimes([...climbTimes, '']);

  const updateClimbTime = (index: number, value: string) => {
    const newTimes = [...climbTimes];
    newTimes[index] = value;
    setClimbTimes(newTimes);
  };

  const saveSpeedSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAtlet || !speedDate) return alert('Pilih atlet dan tanggal!');

    const validTimes = climbTimes.map(t => parseFloat(t)).filter(t => !isNaN(t) && t > 0);
    if (validTimes.length === 0) return alert('Isi minimal 1 waktu!');

    const bestTime = Math.min(...validTimes);
    setSpeedLoading(true);

    const { error } = await supabase.from('performance_logs').insert({
      athlete_name: selectedAtlet,
      session_date: speedDate,
      times: validTimes,
      best_time: bestTime,
      notes: speedNotes,
      session_type: 'Speed'
    });

    if (error) {
      alert('Gagal: ' + error.message);
    } else {
      alert(`Sesi Speed berhasil disimpan!\nBest Time: ${bestTime.toFixed(2)} detik`);
      setClimbTimes(['']);
      setSpeedNotes('');
      setSpeedDate('');
    }
    setSpeedLoading(false);
  };

  const savePrestasi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formPrestasi.NamaAtlet || !formPrestasi.JenisKejuaraan || !formPrestasi.katagori || !formPrestasi.Tanggal || !formPrestasi.Medali) {
      return alert('Mohon isi semua field prestasi!');
    }

    const { error } = await supabase.from('prestasi_atlet').insert([formPrestasi]);

    if (error) {
      alert('Gagal simpan: ' + error.message);
    } else {
      alert('Prestasi berhasil disimpan!');
      setFormPrestasi({ NamaAtlet: '', JenisKejuaraan: '', katagori: '', Tanggal: '', Lokasi: '', Medali: '' });
      fetchAllData();
    }
  };

  const deletePrestasi = async (id: number) => {
    if (!confirm('Yakin ingin menghapus?')) return;
    const { error } = await supabase.from('prestasi_atlet').delete().eq('id', id);
    if (error) alert('Gagal menghapus');
    else {
      alert('Prestasi dihapus!');
      fetchAllData();
    }
  };

  const saveClimbingProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAtlet) return alert('Pilih Atlet!');

    const newWeek = {
      athlete_name: selectedAtlet,
      minggu: Number(climbingForm.minggu) || 1,
      grade: climbingForm.grade || "6b",
      gradeNumeric: Number(climbingForm.gradeNumeric) || 0,
      sesiTotal: Number(climbingForm.sesiTotal) || 0,
      sesiClimbing: Number(climbingForm.sesiClimbing) || 0,
      sesiStrength: Number(climbingForm.sesiStrength) || 0,
      sesiEnduranceMobility: Number(climbingForm.sesiEnduranceMobility) || 0,
      volumeClimbing: Number(climbingForm.volumeClimbing) || 0,
      sends: Number(climbingForm.sends) || 0,
      fingerHang20mm: Number(climbingForm.fingerHang20mm) || 0,
      weightedPullupKg: Number(climbingForm.weightedPullupKg) || 0,
      corePlankSec: Number(climbingForm.corePlankSec) || 0,
      enduranceArcMin: Number(climbingForm.enduranceArcMin) || 0,
    };

    const { error } = await supabase.from('climbing_progress').insert([newWeek]);
    if (error) alert('Gagal: ' + error.message);
    else {
      alert('Data Climbing berhasil disimpan!');
      fetchAllData();
    }
  };

  const saveUpcomingTraining = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAtlet || !upcomingForm.Tanggal || !upcomingForm.JenisSesi) {
      return alert('Lengkapi data!');
    }

    const { error } = await supabase.from('upcoming_training').insert([{
      athlete_name: selectedAtlet,
      tanggal: upcomingForm.Tanggal,
      jenis_sesi: upcomingForm.JenisSesi,
      lokasi: upcomingForm.Lokasi,
      catatan: upcomingForm.Catatan
    }]);

    if (error) alert('Gagal: ' + error.message);
    else {
      alert('Jadwal berhasil disimpan!');
      setUpcomingForm({ Tanggal: '', JenisSesi: '', Lokasi: '', Catatan: '' });
      fetchUpcomingTrainings();
    }
  };

  const deleteUpcomingTraining = async (id: number) => {
    if (!confirm('Hapus jadwal ini?')) return;
    await supabase.from('upcoming_training').delete().eq('id', id);
    fetchUpcomingTrainings();
  };

  const deleteSession = async (id: number) => {
    if (!confirm('Hapus data latihan?')) return;
    await supabase.from('coach_sessions').delete().eq('id', id);
    fetchAllData();
  };

  const deleteClimbingWeek = async (athleteName: string, minggu: number) => {
    if (!confirm('Hapus data minggu ini?')) return;
    await supabase.from('climbing_progress').delete().eq('athlete_name', athleteName).eq('minggu', minggu);
    fetchAllData();
  };

  const sessionsByDate = sessions.reduce((acc, session) => {
    const date = session.Tanggal;
    if (!acc[date]) acc[date] = [];
    acc[date].push(session);
    return acc;
  }, {} as Record<string, TrainingSession[]>);

  const sortedDates = Object.keys(sessionsByDate).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  const inputStyle = { width: '100%', padding: '12px', margin: '8px 0', borderRadius: '8px', background: '#334155', color: 'white', border: 'none' };
  const buttonStyle = { padding: '12px 30px', background: '#22c55e', color: 'black', border: 'none', borderRadius: '8px', fontWeight: 'bold', marginTop: '10px' };

  const filteredPrestasi = prestasiList.filter(p => p.NamaAtlet === formPrestasi.NamaAtlet);

  return (
    <div style={{ background: '#0f172a', minHeight: '100vh', color: 'white' }}>
      {!isLoggedIn ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
          <div style={{ background: '#1e2937', padding: '50px', borderRadius: '24px', width: '400px', textAlign: 'center' }}>
            <h1 style={{ fontSize: '32px', marginBottom: '30px' }}>Login Pelatih</h1>
            <form onSubmit={handleLogin}>
              <input type="text" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} style={inputStyle} required />
              <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} style={inputStyle} required />
              {error && <p style={{ color: 'red' }}>{error}</p>}
              <button type="submit" disabled={loading} style={buttonStyle}>
                {loading ? 'Loading...' : 'Login'}
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div>
          <nav style={{ padding: '20px 40px', background: '#1e2937', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h1>Coach Dashboard</h1>
            <button onClick={handleLogout} style={{ padding: '10px 20px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '10px' }}>Logout</button>
          </nav>

          {/* TAB BAR */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', padding: '20px 40px', background: '#0f172a' }}>
            {[
              { id: 'certificate', label: 'Upload Sertifikat' },
              { id: 'program', label: 'Program Latihan' },
              { id: 'speed', label: 'Speed Climbing' },
              { id: 'climbing', label: 'Climbing Progress' },
              { id: 'upcoming', label: 'Jadwal Mendatang' },
              { id: 'prestasi', label: 'Prestasi' },
              { id: 'riwayat', label: 'Riwayat Latihan' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '12px 22px',
                  background: activeTab === tab.id ? '#f97316' : '#334155',
                  color: 'white',
                  border: 'none',
                  borderRadius: '10px',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ padding: '0 40px 40px', maxWidth: '1200px', margin: '0 auto' }}>

            {activeTab === 'certificate' && (
              <div style={{ background: '#1e2937', padding: '30px', borderRadius: '16px' }}>
                <h2 style={{ color: '#22c55e' }}>Upload Sertifikat</h2>
                <form onSubmit={handleUploadCertificate}>
                  <select value={selectedAthleteForCert} onChange={(e) => setSelectedAthleteForCert(e.target.value)} style={inputStyle} required>
                    <option value="">-- Pilih Atlet --</option>
                    {atletList.map((nama, i) => <option key={i} value={nama}>{nama}</option>)}
                  </select>
                  <input type="text" placeholder="Nama Sertifikat" value={certificateName} onChange={(e) => setCertificateName(e.target.value)} style={inputStyle} required />
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFileChange} style={{ margin: '15px 0' }} required />
                  <button type="submit" style={buttonStyle}>Upload Sertifikat</button>
                </form>
              </div>
            )}

            {activeTab === 'program' && (
              <div style={{ background: '#1e2937', padding: '30px', borderRadius: '16px' }}>
                <h2>Input Program Latihan</h2>
                <form onSubmit={saveSession}>
                  <select value={selectedAtlet} onChange={(e) => setSelectedAtlet(e.target.value)} style={inputStyle} required>
                    <option value="">-- Pilih Atlet --</option>
                    {atletList.map((nama, i) => <option key={i} value={nama}>{nama}</option>)}
                  </select>
                  <input type="date" value={formSession.Tanggal} onChange={(e) => setFormSession({...formSession, Tanggal: e.target.value})} style={inputStyle} required />
                  <select value={formSession.JenisSesi} onChange={(e) => setFormSession({...formSession, JenisSesi: e.target.value})} style={inputStyle} required>
                    <option value="">Pilih Jenis Sesi</option>
                    <option value="Bouldering">Bouldering</option>
                    <option value="Lead Climbing">Lead Climbing</option>
                    <option value="Speed">Speed Climbing</option>
                    <option value="Technique">Technique Drill</option>
                    <option value="Endurance">Endurance</option>
                  </select>
                  <input type="text" placeholder="Lokasi" value={formSession.Lokasi} onChange={(e) => setFormSession({...formSession, Lokasi: e.target.value})} style={inputStyle} />
                  <textarea placeholder="Catatan" value={formSession.Catatan} onChange={(e) => setFormSession({...formSession, Catatan: e.target.value})} style={{...inputStyle, minHeight: '100px'}} />
                  <button type="submit" style={buttonStyle}>Simpan Program</button>
                </form>
              </div>
            )}

            {activeTab === 'speed' && (
              <div style={{ background: '#1e2937', padding: '30px', borderRadius: '16px' }}>
                <h2 style={{ color: '#f97316' }}>Input Sesi Speed Climbing</h2>
                <form onSubmit={saveSpeedSession}>
                  <select value={selectedAtlet} onChange={(e) => setSelectedAtlet(e.target.value)} style={inputStyle} required>
                    <option value="">-- Pilih Atlet --</option>
                    {atletList.map((nama, i) => <option key={i} value={nama}>{nama}</option>)}
                  </select>
                  <input type="date" value={speedDate} onChange={(e) => setSpeedDate(e.target.value)} style={inputStyle} required />
                  {climbTimes.map((time, index) => (
                    <input key={index} type="number" step="0.01" placeholder={`Percobaan ${index + 1}`} value={time} onChange={(e) => updateClimbTime(index, e.target.value)} style={inputStyle} />
                  ))}
                  <button type="button" onClick={addClimbTime} style={{ ...buttonStyle, background: '#334155', color: 'white' }}>+ Tambah Percobaan</button>
                  <textarea placeholder="Catatan" value={speedNotes} onChange={(e) => setSpeedNotes(e.target.value)} style={{...inputStyle, minHeight: '80px'}} />
                  <button type="submit" disabled={speedLoading} style={{ ...buttonStyle, background: '#f97316', color: 'white' }}>
                    {speedLoading ? 'Menyimpan...' : 'Simpan Sesi Speed'}
                  </button>
                </form>
              </div>
            )}

            {activeTab === 'climbing' && (
              <div style={{ background: '#1e2937', padding: '30px', borderRadius: '16px' }}>
                <h2 style={{ color: '#3b82f6' }}>Climbing Progress</h2>
                <form onSubmit={saveClimbingProgress}>
                  <select value={selectedAtlet} onChange={(e) => setSelectedAtlet(e.target.value)} style={inputStyle} required>
                    <option value="">-- Pilih Atlet --</option>
                    {atletList.map((nama, i) => <option key={i} value={nama}>{nama}</option>)}
                  </select>
                  <input type="number" placeholder="Minggu" value={climbingForm.minggu} onChange={(e) => setClimbingForm({...climbingForm, minggu: Number(e.target.value)})} style={inputStyle} />
                  <input type="text" placeholder="Grade" value={climbingForm.grade} onChange={(e) => setClimbingForm({...climbingForm, grade: e.target.value})} style={inputStyle} />
                  <button type="submit" style={{ ...buttonStyle, background: '#3b82f6', color: 'white' }}>Simpan Progress</button>
                </form>
              </div>
            )}

            {activeTab === 'upcoming' && (
              <div style={{ background: '#1e2937', padding: '30px', borderRadius: '16px' }}>
                <h2 style={{ color: '#eab308' }}>Jadwal Mendatang</h2>
                <form onSubmit={saveUpcomingTraining}>
                  <select value={selectedAtlet} onChange={(e) => setSelectedAtlet(e.target.value)} style={inputStyle} required>
                    <option value="">-- Pilih Atlet --</option>
                    {atletList.map((nama, i) => <option key={i} value={nama}>{nama}</option>)}
                  </select>
                  <input type="date" value={upcomingForm.Tanggal} onChange={(e) => setUpcomingForm({...upcomingForm, Tanggal: e.target.value})} style={inputStyle} />
                  <input type="text" placeholder="Jenis Sesi" value={upcomingForm.JenisSesi} onChange={(e) => setUpcomingForm({...upcomingForm, JenisSesi: e.target.value})} style={inputStyle} />
                  <button type="submit" style={{ ...buttonStyle, background: '#eab308', color: 'black' }}>Simpan Jadwal</button>
                </form>
              </div>
            )}

            {activeTab === 'prestasi' && (
              <div style={{ background: '#1e2937', padding: '30px', borderRadius: '16px' }}>
                <h2>Input Prestasi</h2>
                <form onSubmit={savePrestasi}>
                  <select value={formPrestasi.NamaAtlet} onChange={(e) => setFormPrestasi({...formPrestasi, NamaAtlet: e.target.value})} style={inputStyle} required>
                    <option value="">-- Pilih Atlet --</option>
                    {atletList.map((nama, i) => <option key={i} value={nama}>{nama}</option>)}
                  </select>
                  <input 
                     type="text" 
                      placeholder="Kategori" 
                      value={formPrestasi.katagori} 
                      onChange={(e) => setFormPrestasi({...formPrestasi, katagori: e.target.value})} 
                      style={inputStyle} 
                      required 
                    />
                  <input type="text" placeholder="Jenis Kejuaraan" value={formPrestasi.JenisKejuaraan} onChange={(e) => setFormPrestasi({...formPrestasi, JenisKejuaraan: e.target.value})} style={inputStyle} />
                  <input type="text" placeholder="Lokasi" value={formPrestasi.Lokasi } onChange={(e) => setFormPrestasi({...formPrestasi, Lokasi: e.target.value})} style={inputStyle} />
                  <input type="date" value={formPrestasi.Tanggal} onChange={(e) => setFormPrestasi({...formPrestasi, Tanggal: e.target.value})} style={inputStyle} />
                  <select value={formPrestasi.Medali} onChange={(e) => setFormPrestasi({...formPrestasi, Medali: e.target.value})} style={inputStyle}>
                    <option value="">Pilih Medali</option>
                    <option value="Emas">Emas</option>
                    <option value="Perak">Perak</option>
                    <option value="Perunggu">Perunggu</option>
                  </select>
                  <button type="submit" style={{ ...buttonStyle, background: '#eab308', color: 'black' }}>Simpan Prestasi</button>
                </form>
              </div>
            )}

            {activeTab === 'riwayat' && (
  <div style={{ background: '#1e2937', padding: '30px', borderRadius: '16px' }}>
    <h2>Riwayat Latihan</h2>

    {/* Gabungkan semua tanggal dari kedua tabel */}
    {(() => {
      const allDatesSet = new Set<string>();

      sessions.forEach(s => allDatesSet.add(s.Tanggal));
      performanceLogs.forEach(log => allDatesSet.add(log.session_date));

      const allDates = Array.from(allDatesSet).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

      return (
        <>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '15px' }}>
            {allDates.map(date => {
              const sessionCount = sessions.filter(s => s.Tanggal === date).length;
              const logCount = performanceLogs.filter(l => l.session_date === date).length;
              const total = sessionCount + logCount;

              return (
                <button
                  key={date}
                  onClick={() => setSelectedDate(selectedDate === date ? null : date)}
                  style={{
                    padding: '10px 18px',
                    background: selectedDate === date ? '#22c55e' : '#334155',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer'
                  }}
                >
                  {date} ({total})
                </button>
              );
            })}
          </div>

          {selectedDate && (
            <div style={{ marginTop: '20px' }}>
              {/* Tampilkan dari coach_sessions */}
              {sessions
                .filter(s => s.Tanggal === selectedDate)
                .map(s => (
                  <div key={`session-${s.id}`} style={{ background: '#0f172a', padding: '15px', marginTop: '10px', borderRadius: '10px' }}>
                    <strong>{s.NamaAtlet}</strong> — {s.JenisSesi}
                    <span style={{ marginLeft: '10px', background: '#334155', padding: '2px 8px', borderRadius: '6px', fontSize: '12px' }}>
                      Program Latihan
                    </span>
                    <button
                      onClick={() => deleteSession(s.id)}
                      style={{ float: 'right', background: '#ef4444', color: 'white', border: 'none', padding: '4px 10px', borderRadius: '6px' }}
                    >
                      Hapus
                    </button>
                    {s.Catatan && <p style={{ margin: '8px 0 0', color: '#94a3b8', fontSize: '14px' }}>{s.Catatan}</p>}
                  </div>
                ))}

              {/* Tampilkan dari performance_logs (Speed) */}
              {performanceLogs
                .filter(log => log.session_date === selectedDate)
                .map(log => (
                  <div key={`log-${log.id}`} style={{ background: '#0f172a', padding: '15px', marginTop: '10px', borderRadius: '10px', borderLeft: '4px solid #f97316' }}>
                    <strong>{log.athlete_name}</strong> — Speed Climbing
                    <span style={{ marginLeft: '10px', background: '#f97316', color: 'black', padding: '2px 8px', borderRadius: '6px', fontSize: '12px' }}>
                      Speed
                    </span>
                    <div style={{ marginTop: '8px', fontSize: '14px' }}>
                      <div>Best Time: <strong>{log.best_time?.toFixed(2)} detik</strong></div>
                      <div>Times: {Array.isArray(log.times) ? log.times.join(', ') : log.times}</div>
                      {log.notes && <div style={{ color: '#94a3b8', marginTop: '4px' }}>{log.notes}</div>}
                    </div>
                  </div>
                              ))}
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              )}

          </div>
        </div>
      )}
    </div>
  );
}