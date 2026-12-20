'use client';

import { useState, useEffect, useRef } from 'react';
import { Line, Radar, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  RadarController,
  RadialLinearScale,
} from 'chart.js';
import { jsPDF } from 'jspdf';
import { supabase } from '@/lib/supabase';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  RadarController,
  RadialLinearScale
);

// ==================== TIPE DATA ====================
type Atlet = {
  id: number;
  Nama: string;
  TempatLahir?: string;
  TanggalLahir?: string;
  Usia: number;
  Alamat?: string;
  RiwayatPenyakit?: string;
  GolonganDarah: string;
  Foto?: string;
  Nokiat: string;
  JenisKelamin?: string;
  Level?: string;
};

type TrainingSession = {
  id: number;
  NamaAtlet: string;
  Tanggal: string;
  JenisSesi: string;
  Grade?: string;
  EnergyLevel?: string;
  Fatigue?: string;
  Catatan?: string;
  Durasi?: string;
  Kekuatan?: string;
  DayaTahan?: string;
  DayaLedak?: string;
  Kecepatan?: string;
  Kelentukan?: string;
  Keseimbangan?: string;
  Koordinasi?: string;
  Ketepatan?: string;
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

type AthleteCertificate = {
  id: string;
  athlete_name: string;
  certificate_name: string;
  file_url: string;
  uploaded_at: string;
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

type UpcomingTraining = {
  id: number;
  athlete_name: string;
  tanggal: string;
  jenis_sesi: string;
  lokasi?: string;
  catatan?: string;
};

type PerformanceLog = {
  id: number;
  athlete_name: string;
  session_date: string;
  times: number[];
  best_time: number;
  notes?: string;
  session_type: string;
};

export default function AthletesPage() {
  const [atlets, setAtlets] = useState<Atlet[]>([]);
  const [allSessions, setAllSessions] = useState<TrainingSession[]>([]);
  const [prestasiList, setPrestasiList] = useState<PrestasiAtlet[]>([]);
  const [certificates, setCertificates] = useState<AthleteCertificate[]>([]);
  const [selectedAtlet, setSelectedAtlet] = useState<Atlet | null>(null);
  const [activeSection, setActiveSection] = useState('overview');
  const [climbingData, setClimbingData] = useState<Record<string, ClimbingTrainingWeek[]>>({});
  const [upcomingTrainings, setUpcomingTrainings] = useState<UpcomingTraining[]>([]);
  const [speedLogs, setSpeedLogs] = useState<PerformanceLog[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const lineRef = useRef<HTMLDivElement>(null);
  const radarRef = useRef<HTMLDivElement>(null);
  const climbingRef = useRef<HTMLDivElement>(null);
  const strengthChartRef = useRef<HTMLDivElement>(null);
  const combinedChartRef = useRef<HTMLDivElement>(null);
  const speedChartRef = useRef<HTMLDivElement>(null);

  const calculateAge = (tanggalLahir?: string): string => {
    if (!tanggalLahir) return '-';
    const birthDate = new Date(tanggalLahir);
    const today = new Date();
    let years = today.getFullYear() - birthDate.getFullYear();
    let months = today.getMonth() - birthDate.getMonth();
    if (months < 0 || (months === 0 && today.getDate() < birthDate.getDate())) {
      years--;
      months += 12;
    }
    return `${years} tahun ${months} bulan`;
  };

  // ==================== LOAD DATA LIST (RINGAN) ====================
  useEffect(() => {
    const fetchAtlets = async () => {
      setLoadingList(true);
      try {
        const { data } = await supabase
          .from('atlets')
          .select('*')
          .order('Nama');
        if (data) setAtlets(data);
      } catch (error) {
        console.error('Gagal memuat data atlet:', error);
      } finally {
        setLoadingList(false);
      }
    };

    fetchAtlets();
  }, []);

  // ==================== LOAD DATA DETAIL (HANYA SAAT DIPILIH) ====================
  useEffect(() => {
    if (!selectedAtlet) return;

    const fetchDetailData = async () => {
      setLoadingDetail(true);
      try {
        // Ambil sessions
        const { data: sessionsData } = await supabase
          .from('coach_sessions')
          .select('*')
          .eq('NamaAtlet', selectedAtlet.Nama);
        if (sessionsData) setAllSessions(sessionsData);

        // Ambil prestasi
        const { data: prestasiData } = await supabase
          .from('prestasi_atlet')
          .select('*')
          .eq('NamaAtlet', selectedAtlet.Nama);
        if (prestasiData) setPrestasiList(prestasiData);

        // Ambil climbing
        const { data: climbingRaw } = await supabase
          .from('climbing_progress')
          .select('*')
          .eq('athlete_name', selectedAtlet.Nama);
        if (climbingRaw) {
          setClimbingData(prev => ({
            ...prev,
            [selectedAtlet.Nama]: climbingRaw
          }));
        }

        // Ambil certificates
        const { data: certData } = await supabase
          .from('certificates')
          .select('*')
          .eq('athlete_name', selectedAtlet.Nama)
          .order('uploaded_at', { ascending: false });
        if (certData) setCertificates(certData || []);

        // Ambil upcoming
        const { data: upcomingData } = await supabase
          .from('upcoming_training')
          .select('*')
          .eq('athlete_name', selectedAtlet.Nama)
          .order('tanggal', { ascending: true });
        if (upcomingData) setUpcomingTrainings(upcomingData);

        // === BARU: Ambil Speed Logs ===
        const { data: speedData } = await supabase
          .from('performance_logs')
          .select('*')
          .eq('athlete_name', selectedAtlet.Nama)
          .eq('session_type', 'Speed')
          .order('session_date', { ascending: true });
        if (speedData) setSpeedLogs(speedData);

      } catch (error) {
        console.error('Gagal memuat detail atlet:', error);
      } finally {
        setLoadingDetail(false);
      }
    };

    fetchDetailData();
  }, [selectedAtlet]);

  const filteredAtlets = atlets.filter(atlet =>
    atlet.Nama.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const atletSessions = allSessions
    .filter(s => selectedAtlet && s.NamaAtlet === selectedAtlet.Nama)
    .sort((a, b) => new Date(a.Tanggal).getTime() - new Date(b.Tanggal).getTime());

  const atletPrestasi = prestasiList.filter(p => selectedAtlet && p.NamaAtlet === selectedAtlet.Nama);

  const totalSessions = atletSessions.length;
  const avgEnergy = totalSessions > 0
    ? (atletSessions.reduce((sum, s) => sum + parseInt(s.EnergyLevel || '0'), 0) / totalSessions).toFixed(1)
    : '0';
  const avgFatigue = totalSessions > 0
    ? (atletSessions.reduce((sum, s) => sum + parseInt(s.Fatigue || '0'), 0) / totalSessions).toFixed(1)
    : '0';

  const fitnessKeys = ['Kekuatan', 'DayaTahan', 'DayaLedak', 'Kecepatan', 'Kelentukan', 'Keseimbangan', 'Koordinasi', 'Ketepatan'];

  const fitnessAverages = fitnessKeys.map(key => {
    const values = atletSessions.map(s => parseInt((s as any)[key] || '0')).filter(v => v > 0);
    return values.length > 0 ? parseFloat((values.reduce((a, b) => a + b, 0) / values.length).toFixed(1)) : 0;
  });

  const atletClimbing = selectedAtlet
    ? [...(climbingData[selectedAtlet.Nama] || [])].sort((a, b) => a.minggu - b.minggu)
    : [];

  const weeklyEvaluation = atletClimbing
    .slice(-2)
    .map((week, index, arr) => {
      const prevWeek = arr[index - 1];
      return {
        minggu: week.minggu,
        grade: week.grade,
        gradeNumeric: week.gradeNumeric,
        volume: week.volumeClimbing,
        sends: week.sends,
        fingerHang: week.fingerHang20mm,
        pullUp: week.weightedPullupKg,
        energyAvg: Number(avgEnergy) || 0,
        improvement: prevWeek ? (week.gradeNumeric - prevWeek.gradeNumeric) : 0
      };
    });

  // ==================== STATISTIK ====================
  const gradeToNumber = (grade: string) => {
    if (!grade) return 0;
    const match = grade.match(/(\d)([a-cA-C]?)/);
    if (!match) return 0;
    const num = parseInt(match[1]);
    const letter = (match[2] || 'a').toLowerCase();
    return num + (letter === 'a' ? 0 : letter === 'b' ? 0.3 : 0.6);
  };

  const totalSesi = atletSessions.length;

  const bestGrade = atletSessions.length > 0
    ? atletSessions
        .map(s => s.Grade)
        .filter(Boolean)
        .sort((a, b) => gradeToNumber(a || '') - gradeToNumber(b || ''))
        .pop() || '-'
    : '-';

  const rataRataGrade = atletSessions.length > 0
    ? (
        atletSessions
          .map(s => gradeToNumber(s.Grade || ''))
          .filter(n => n > 0)
          .reduce((a, b) => a + b, 0) /
        (atletSessions.filter(s => s.Grade).length || 1)
      ).toFixed(1)
    : '0';

  const sekarang = new Date();
  const sesiBulanIni = atletSessions.filter(s => {
    const tgl = new Date(s.Tanggal);
    return tgl.getMonth() === sekarang.getMonth() && tgl.getFullYear() === sekarang.getFullYear();
  }).length;

  const totalMenit = atletSessions.reduce((sum, s) => {
    const durasi = parseInt(s.Durasi || '0');
    return sum + (isNaN(durasi) ? 0 : durasi);
  }, 0);
  const totalJam = (totalMenit / 60).toFixed(1) + 'h';

  const highGradeCount = atletSessions.filter(s => gradeToNumber(s.Grade || '') >= 6.5).length;
  const highGradeRate = totalSesi > 0 ? Math.round((highGradeCount / totalSesi) * 100) + '%' : '0%';

  // ==================== SPEED STATS ====================
  const personalBest = speedLogs.length > 0 
    ? Math.min(...speedLogs.map(log => log.best_time)) 
    : null;

  const avgBestTime = speedLogs.length > 0
    ? (speedLogs.reduce((sum, log) => sum + log.best_time, 0) / speedLogs.length).toFixed(2)
    : null;

  // ==================== CHART DATA ====================
  const lineData = {
    labels: atletSessions.map(s => new Date(s.Tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })),
    datasets: [
      { label: 'Energy Level', data: atletSessions.map(s => parseInt(s.EnergyLevel || '0')), borderColor: '#38bdf8', backgroundColor: 'rgba(56,189,248,0.15)', tension: 0.4, fill: true },
      { label: 'Fatigue Level', data: atletSessions.map(s => parseInt(s.Fatigue || '0')), borderColor: '#f97316', backgroundColor: 'rgba(249,115,22,0.15)', tension: 0.4, fill: true },
    ],
  };

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: '#cbd5e1' } } },
    scales: {
      y: { min: 0, max: 10, grid: { color: 'rgba(255,255,255,0.1)' }, ticks: { color: '#94a3b8' } },
      x: { grid: { color: 'rgba(255,255,255,0.1)' }, ticks: { color: '#94a3b8' } },
    },
  } as const;

  const radarData = {
    labels: fitnessKeys,
    datasets: [{
      label: 'Rata-rata Performa',
      data: fitnessAverages,
      borderColor: '#fb923c',
      backgroundColor: 'rgba(251,146,60,0.25)',
      borderWidth: 2
    }],
  };

  const radarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      r: { min: 0, max: 10, grid: { color: 'rgba(255,255,255,0.1)' }, pointLabels: { color: '#cbd5e1' }, ticks: { color: '#94a3b8' } }
    },
    plugins: { legend: { labels: { color: '#cbd5e1' } } },
  } as const;

  const gradeChartData = {
    labels: atletClimbing.map(c => `Minggu ${c.minggu}`),
    datasets: [{
      label: 'Grade Maksimal',
      data: atletClimbing.map(c => c.gradeNumeric),
      borderColor: '#3b82f6',
      backgroundColor: 'rgba(59, 130, 246, 0.25)',
      borderWidth: 3,
      tension: 0.4,
      fill: true,
    }],
  };

  const gradeOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: '#cbd5e1' } } },
    scales: {
      y: { grid: { color: 'rgba(255,255,255,0.1)' }, ticks: { color: '#94a3b8' } },
      x: { grid: { color: 'rgba(255,255,255,0.1)' }, ticks: { color: '#94a3b8' } },
    },
  } as const;

  const strengthChartData = {
    labels: atletClimbing.map(c => `Minggu ${c.minggu}`),
    datasets: [
      { label: 'Finger Hang (detik)', data: atletClimbing.map(c => c.fingerHang20mm), borderColor: '#8b5cf6', backgroundColor: 'rgba(139, 92, 246, 0.2)', tension: 0.3, borderWidth: 3 },
      { label: 'Weighted Pull-up (kg)', data: atletClimbing.map(c => c.weightedPullupKg), borderColor: '#f97316', backgroundColor: 'rgba(249, 115, 22, 0.2)', tension: 0.3, borderWidth: 3 },
    ],
  };

  const strengthOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: '#cbd5e1' } } },
    scales: {
      y: { grid: { color: 'rgba(255,255,255,0.1)' }, ticks: { color: '#94a3b8' } },
      x: { grid: { color: 'rgba(255,255,255,0.1)' }, ticks: { color: '#94a3b8' } },
    },
  } as const;

  const combinedChartData = {
    labels: atletClimbing.map(c => `Minggu ${c.minggu}`),
    datasets: [
      {
        label: 'Grade Maksimal',
        data: atletClimbing.map(c => Number(c.gradeNumeric) || 0),
        backgroundColor: '#3b82f6',
        borderColor: '#3b82f6',
        borderWidth: 2,
        yAxisID: 'y'
      },
      {
        label: 'Volume Climbing',
        data: atletClimbing.map(c => Number(c.volumeClimbing) || 0),
        backgroundColor: '#22c55e',
        borderColor: '#22c55e',
        borderWidth: 1,
        yAxisID: 'y1'
      },
      {
        label: 'Total Sends',
        data: atletClimbing.map(c => Number(c.sends) || 0),
        backgroundColor: '#eab308',
        borderColor: '#eab308',
        borderWidth: 1,
        yAxisID: 'y1'
      }
    ]
  };

  const combinedChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: '#cbd5e1' } }
    },
    scales: {
      y: {
        type: 'linear' as const,
        position: 'left' as const,
        grid: { color: 'rgba(255,255,255,0.1)' },
        ticks: { color: '#94a3b8' }
      },
      y1: {
        type: 'linear' as const,
        position: 'right' as const,
        grid: { drawOnChartArea: false },
        ticks: { color: '#94a3b8' }
      },
      x: {
        grid: { color: 'rgba(255,255,255,0.1)' },
        ticks: { color: '#94a3b8' }
      }
    }
  };

  // ==================== SPEED CHART ====================
  const speedChartData = {
    labels: speedLogs.map(log => new Date(log.session_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })),
    datasets: [{
      label: 'Best Time (detik)',
      data: speedLogs.map(log => log.best_time),
      borderColor: '#f97316',
      backgroundColor: 'rgba(249, 115, 22, 0.2)',
      tension: 0.3,
      fill: true,
      pointBackgroundColor: '#fb923c',
      pointRadius: 5,
    }],
  };

  const speedChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { 
      legend: { labels: { color: '#cbd5e1' } },
      tooltip: {
        callbacks: {
          label: (context: any) => `Best Time: ${context.parsed.y.toFixed(2)} detik`
        }
      }
    },
    scales: {
      y: { 
        reverse: true, // waktu lebih kecil = lebih baik
        grid: { color: 'rgba(255,255,255,0.1)' }, 
        ticks: { color: '#94a3b8' },
        title: { display: true, text: 'Waktu (detik)', color: '#94a3b8' }
      },
      x: { grid: { color: 'rgba(255,255,255,0.1)' }, ticks: { color: '#94a3b8' } },
    },
  } as const;

  // Ambil bitmap langsung dari canvas Chart.js. Ini menghindari PNG rusak
  // yang sebelumnya memicu error jsPDF: "wrong PNG signature".
  const addChartToPDF = async (
    doc: jsPDF,
    ref: React.RefObject<HTMLDivElement | null>,
    y: number,
    title: string,
    options?: { height?: number; width?: number }
  ): Promise<number> => {
    const chartCanvas = ref.current?.querySelector('canvas') as HTMLCanvasElement | null;
    if (!chartCanvas || chartCanvas.width < 2 || chartCanvas.height < 2) return y;

    try {
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      const imageData = chartCanvas.toDataURL('image/jpeg', 0.92);
      if (!imageData.startsWith('data:image/jpeg;base64,')) return y;

      const pageHeight = doc.internal.pageSize.getHeight();
      const imageWidth = options?.width ?? 170;
      const imageHeight = options?.height ?? 68;
      if (y + imageHeight + 14 > pageHeight - 12) {
        doc.addPage();
        y = 28;
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(20, 35, 55);
      doc.text(title, 20, y);
      y += 5;
      doc.addImage(imageData, 'JPEG', 20, y, imageWidth, imageHeight, undefined, 'MEDIUM');
      return y + imageHeight + 12;
    } catch (error) {
      console.warn(`Grafik ${title} tidak dapat dimasukkan ke PDF:`, error);
      return y;
    }
  };

  const downloadPDF = async () => {
    if (!selectedAtlet) return;
    alert("Sedang membuat PDF... Mohon tunggu sebentar.");

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    let y = 45;

    doc.setFillColor(10, 20, 40);
    doc.rect(0, 0, pageWidth, 35, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text('CICAPORA SPORT CLIMBING', pageWidth / 2, 15, { align: 'center' });
    doc.setFontSize(12);
    doc.text('LAPORAN LENGKAP PROGRES ATLET', pageWidth / 2, 23, { align: 'center' });

    doc.setTextColor(0);
    doc.setFontSize(14);
    doc.text('BIODATA ATLET', 20, y);
    y += 6;
    doc.line(20, y, pageWidth - 20, y);
    y += 10;

    if (selectedAtlet.Foto) {
      try { doc.addImage(selectedAtlet.Foto, 'JPEG', pageWidth - 70, y - 3, 50, 50); } catch (e) {}
    }

    doc.setFontSize(11);

    const addLine = (label: string, value: any) => {
      if (y > 280) { doc.addPage(); y = 30; }
      doc.text(label, 20, y);
      const valueText = `: ${value || '-'}`;
      const lines = doc.splitTextToSize(valueText, pageWidth - 100);
      doc.text(lines, 80, y);
      y += lines.length * 7;
    };

    addLine("Nama Lengkap", selectedAtlet.Nama);
    addLine("Usia", calculateAge(selectedAtlet.TanggalLahir));
    addLine("Jenis Kelamin", selectedAtlet.JenisKelamin);
    addLine("Level", selectedAtlet.Level);
    addLine("Tempat Lahir", selectedAtlet.TempatLahir);
    addLine("Tanggal Lahir", selectedAtlet.TanggalLahir);
    addLine("Golongan Darah", selectedAtlet.GolonganDarah);
    addLine("Alamat", selectedAtlet.Alamat);
    addLine("No kiat", selectedAtlet.Nokiat);
    addLine("Riwayat Penyakit", selectedAtlet.RiwayatPenyakit || "Tidak ada");
    y += 10;

    if (atletPrestasi.length > 0) {
      if (y > 200) { doc.addPage(); y = 30; }
      doc.setFontSize(14);
      doc.text('PRESTASI ATLET', 20, y);
      y += 6;
      doc.line(20, y, pageWidth - 20, y);
      y += 12;

      const colWidth = 58;
      let col = 0;
      let startY = y;

      for (let i = 0; i < atletPrestasi.length; i++) {
        const p = atletPrestasi[i];
        const x = 20 + (col * colWidth);

        if (y > 265) { doc.addPage(); y = 40; startY = y; }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        const title = doc.splitTextToSize(`• ${p.JenisKejuaraan}`, colWidth - 5);
        doc.text(title, x, y);
        y += title.length * 5.5;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        doc.text(`  ${p.Tanggal}`, x, y); y += 5;
        doc.text(`  ${p.katagori}`, x, y); y += 5;

        const loc = doc.splitTextToSize(`  ${p.Lokasi || '-'}`, colWidth - 5);
        doc.text(loc, x, y); y += loc.length * 5;

        doc.setTextColor(0, 150, 0);
        doc.text(`  ${p.Medali}`, x, y);
        doc.setTextColor(0);

        col = (col + 1) % 3;
        if (col === 0) {
          y = startY + 48;
          startY = y;
        } else {
          y = startY;
        }
      }
      y += 25;
    }

    if (y > 220) { doc.addPage(); y = 30; }
    doc.setFontSize(14);
    doc.text('RINGKASAN PERFORMA', 20, y);
    y += 6;
    doc.line(20, y, pageWidth - 20, y);
    y += 8;

    doc.setFontSize(11);
    doc.text(`Total Sesi Latihan : ${totalSessions}`, 20, y); y += 6;
    doc.text(`Rata-rata Energy   : ${avgEnergy} / 10`, 20, y); y += 6;
    doc.text(`Rata-rata Fatigue  : ${avgFatigue} / 10`, 20, y); y += 10;

    // Seluruh grafik performa dimasukkan dari canvas Chart.js dalam format JPEG.
    if (atletSessions.length > 0) {
      y = await addChartToPDF(doc, lineRef, y, 'TREN ENERGY & FATIGUE');
      y = await addChartToPDF(doc, radarRef, y, '8 UNSUR KEBUGARAN JASMANI');
      y = await addChartToPDF(doc, speedChartRef, y, 'TREN SPEED CLIMBING');
    }

    if (fitnessAverages.length > 0) {
      if (y > 225) { doc.addPage(); y = 30; }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text('RINGKASAN 8 UNSUR KEBUGARAN', 20, y);
      y += 8;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      fitnessKeys.forEach((key, index) => {
        if (y > 275) { doc.addPage(); y = 30; }
        doc.text(`${key}: ${fitnessAverages[index]}/10`, 24, y);
        y += 6;
      });
      y += 5;
    }

    if (weeklyEvaluation.length > 0) {
      if (y > 220) { doc.addPage(); y = 30; }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text('EVALUASI MINGGUAN TERAKHIR', 20, y);
      y += 8;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      weeklyEvaluation.forEach((week) => {
        if (y > 270) { doc.addPage(); y = 30; }
        doc.text(
          `Minggu ${week.minggu} | Grade ${week.grade} | Volume ${week.volume} | Sends ${week.sends} | Finger Hang ${week.fingerHang}s | Pull-up ${week.pullUp}kg | Energy ${week.energyAvg.toFixed(1)}/10`,
          20, y, { maxWidth: pageWidth - 40 }
        );
        y += 8;
      });
      y += 4;
    }

    if (speedLogs.length > 0) {
      if (y > 225) { doc.addPage(); y = 30; }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text('RIWAYAT SPEED CLIMBING', 20, y);
      y += 8;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      speedLogs.forEach((log, index) => {
        if (y > 270) { doc.addPage(); y = 30; }
        const date = new Date(log.session_date).toLocaleDateString('id-ID');
        const attempts = Array.isArray(log.times) ? log.times.length : 0;
        const line = `${index + 1}. ${date} | ${log.session_type || 'Speed'} | Best time ${Number(log.best_time).toFixed(2)} detik | ${attempts} percobaan | Catatan: ${log.notes || '-'}`;
        doc.text(doc.splitTextToSize(line, pageWidth - 40), 20, y);
        y += 8;
      });
      y += 4;
    }

    if (atletClimbing.length > 0) {
      if (y > 200) { doc.addPage(); y = 30; }
      doc.setFontSize(14);
      doc.text('PROGRES LATIHAN PANJAT TEBING', 20, y);
      y += 6;
      doc.line(20, y, pageWidth - 20, y);
      y += 8;

      doc.setFontSize(11);
      doc.text(`Total Minggu Data: ${atletClimbing.length}`, 20, y); y += 6;
      if (atletClimbing.length > 1) {
        doc.text(`Grade Awal → Akhir: ${atletClimbing[0].grade} → ${atletClimbing[atletClimbing.length - 1].grade}`, 20, y); y += 6;
      }
      doc.text(`Total Volume: ${atletClimbing.reduce((sum, c) => sum + c.volumeClimbing, 0)}`, 20, y); y += 10;

      atletClimbing.forEach((c, i) => {
        if (y > 255) { doc.addPage(); y = 30; }
        doc.setFontSize(10);
        const weekLine = `${i + 1}. Minggu ${c.minggu} | Grade: ${c.grade} | Volume: ${c.volumeClimbing} | Sends: ${c.sends} | Finger Hang: ${c.fingerHang20mm}s | Weighted Pull-up: ${c.weightedPullupKg}kg | Core: ${c.corePlankSec}s | Endurance: ${c.enduranceArcMin} menit`;
        doc.text(doc.splitTextToSize(weekLine, pageWidth - 40), 20, y);
        y += 8;
      });
      y += 8;

      y = await addChartToPDF(doc, combinedChartRef, y, 'PROGRESS GRADE MAKSIMAL & VOLUME');
      y = await addChartToPDF(doc, climbingRef, y, 'PROGRESS GRADE MAKSIMAL DETAIL');
      y = await addChartToPDF(doc, strengthChartRef, y, 'KEKUATAN JARI & PULLING STRENGTH');
    }

    if (y > 200) { doc.addPage(); y = 30; }
    doc.setFontSize(14);
    doc.text('RIWAYAT LATIHAN', 20, y);
    y += 6;
    doc.line(20, y, pageWidth - 20, y);
    y += 8;

    atletSessions.forEach((s, i) => {
      if (y > 250) { doc.addPage(); y = 30; }
      doc.setFontSize(9.5);
      const sessionTitle = `${i + 1}. ${s.Tanggal} - ${s.JenisSesi} | Grade: ${s.Grade || '-'} | Durasi: ${s.Durasi || '-'} menit`;
      doc.text(doc.splitTextToSize(sessionTitle, pageWidth - 40), 20, y);
      y += 6;
      const sessionDetail = `Energy: ${s.EnergyLevel || '-'} | Fatigue: ${s.Fatigue || '-'} | Kekuatan: ${s.Kekuatan || '-'} | Daya tahan: ${s.DayaTahan || '-'} | Daya ledak: ${s.DayaLedak || '-'} | Kecepatan: ${s.Kecepatan || '-'} | Kelentukan: ${s.Kelentukan || '-'} | Keseimbangan: ${s.Keseimbangan || '-'} | Koordinasi: ${s.Koordinasi || '-'} | Ketepatan: ${s.Ketepatan || '-'}`;
      doc.text(doc.splitTextToSize(sessionDetail, pageWidth - 45), 25, y);
      y += 10;
      if (s.Catatan) {
        if (y > 270) { doc.addPage(); y = 30; }
        doc.text(doc.splitTextToSize(`Catatan: ${s.Catatan}`, pageWidth - 45), 25, y);
        y += 8;
      }
    });

    doc.save(`Laporan_Progres_${selectedAtlet.Nama.replace(/\s+/g, '_')}.pdf`);
    alert("PDF berhasil dibuat dan diunduh!");
  };

  const downloadCertificate = async (url: string, fileName: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = fileName || 'sertifikat.pdf';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      alert('Gagal mendownload file.');
    }
  };

  return (
    <div className="climbpro-page" style={{ minHeight: '100vh', background: '#06152b', color: 'white' }}>

      <style jsx global>{`
        .climbpro-page {
          --cp-bg:#06152b; --cp-panel:#0a2342; --cp-panel2:#0d2b50;
          --cp-border:rgba(92,157,218,.28); --cp-text:#f3f7ff; --cp-muted:#a9bdd5;
          position:relative; isolation:isolate; min-height:100vh; overflow-x:hidden;
          color:var(--cp-text);
          background:radial-gradient(ellipse at 75% 10%,rgba(17,91,155,.26),transparent 38%),
                     radial-gradient(ellipse at 12% 88%,rgba(10,66,125,.22),transparent 42%),
                     linear-gradient(125deg,#041329 0%,#061a35 48%,#071d3b 100%) !important;
        }
        .climbpro-page::before {
          content:""; position:fixed; inset:0; z-index:-1; pointer-events:none; opacity:.27;
          background-image:linear-gradient(90deg,rgba(3,15,32,.72),rgba(3,15,32,.16) 52%,rgba(3,15,32,.48)),
          url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 1000'%3E%3Cdefs%3E%3ClinearGradient id='rock' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop stop-color='%230e4a7c'/%3E%3Cstop offset='1' stop-color='%23031932'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M0 1000V610L180 410 290 490 430 230 580 330 720 120 890 280 1030 70 1190 250 1370 100 1600 300V1000Z' fill='url(%23rock)' opacity='.72'/%3E%3Cpath d='M0 780L210 550 330 620 510 390 660 510 820 300 980 470 1130 270 1310 440 1470 260 1600 390' fill='none' stroke='%231b78b5' stroke-width='8' opacity='.36'/%3E%3Cg fill='%23ff9417' opacity='.82'%3E%3Cpath d='M235 540l24-22 20 18-13 25-28 4zM475 380l25-18 17 20-12 26-28-3zM815 290l23-21 22 19-10 26-29 2zM1120 260l24-19 20 22-13 23-27-2zM1390 390l22-18 21 20-11 24-27-2z'/%3E%3C/g%3E%3C/svg%3E");
          background-size:cover; background-position:center; background-repeat:no-repeat;
        }
        .climbpro-page * { box-sizing:border-box; }
        .climbpro-page h1,.climbpro-page h2,.climbpro-page h3,.climbpro-page h4 { letter-spacing:-.025em; }
        .climbpro-sidebar {
          position:fixed; inset:0 auto 0 0; z-index:40; width:232px; height:100vh;
          display:flex; flex-direction:column; padding:18px 12px 14px; overflow:hidden;
          background:linear-gradient(180deg,rgba(4,24,49,.98),rgba(5,35,68,.96) 62%,rgba(3,19,39,.99));
          border-right:1px solid rgba(71,145,214,.22); box-shadow:12px 0 34px rgba(0,0,0,.22);
        }
        .climbpro-sidebar::after { content:""; position:absolute; left:-30px; right:-30px; bottom:0; height:250px; z-index:-1; opacity:.55;
          background:repeating-linear-gradient(132deg,transparent 0 35px,rgba(33,119,177,.12) 36px 39px,transparent 40px 72px);
          clip-path:polygon(0 48%,28% 10%,46% 38%,68% 0,100% 32%,100% 100%,0 100%); }
        .climbpro-brand { text-align:center; padding:4px 8px 24px; border-bottom:1px solid rgba(105,164,220,.15); }
        .climbpro-brand-mark { height:55px; display:flex; align-items:center; justify-content:center; color:#ff9417; }
        .climbpro-brand-name { margin-top:2px; color:#fff; font-size:24px; font-weight:950; font-style:italic; letter-spacing:-1.2px; }
        .climbpro-brand-name span { color:#ff9417; }
        .climbpro-brand-sub { margin-top:1px; color:#9db4cf; font-size:9px; letter-spacing:.13em; }
        .climbpro-nav { display:grid; gap:7px; margin-top:22px; }
        .climbpro-nav button { width:100%; display:flex; align-items:center; gap:13px; padding:12px 13px;
          border:1px solid transparent; border-radius:12px; background:transparent; color:#e0ebf9;
          font-size:14px; font-weight:650; text-align:left; cursor:pointer; transition:all .18s ease; }
        .climbpro-nav button .nav-icon { width:22px; text-align:center; color:#d5e6fa; font-size:19px; }
        .climbpro-nav button:hover { background:rgba(31,110,190,.22); border-color:rgba(82,158,226,.2); }
        .climbpro-nav button.active { color:#fff; background:linear-gradient(100deg,#ff9b18,#b95712); box-shadow:0 8px 22px rgba(255,130,20,.18); }
        .climbpro-nav button.active .nav-icon { color:#fff; }
        .climbpro-sidebar-status { margin-top:auto; padding:13px 10px 4px; border-top:1px solid rgba(105,164,220,.15); color:#9db4cf; font-size:11px; }
        .climbpro-sidebar-status strong { color:#20d89a; display:block; margin-bottom:4px; font-size:12px; }
        .climbpro-app-main { min-height:100vh; margin-left:232px; position:relative; z-index:1; }
        .climbpro-app-main.no-sidebar { margin-left:0; }
        .climbpro-content { width:100%; max-width:none; margin:0; padding:18px clamp(14px,1.5vw,26px) 34px; }
        .athlete-detail-layout,.athlete-detail-main { display:block; width:100%; min-width:0; }
        .athlete-detail-sidebar { display:none!important; }
        .athlete-dashboard { width:100%; padding:0!important; border:0!important; border-radius:0!important; background:transparent!important; box-shadow:none!important; }
        .athlete-profile { position:relative; isolation:isolate; overflow:hidden; display:flex; align-items:center!important; gap:20px!important; flex-wrap:wrap;
          min-height:126px; margin:0 0 12px!important; padding:12px 16px!important; border:1px solid var(--cp-border)!important;
          border-radius:16px!important; background:linear-gradient(100deg,rgba(4,28,58,.98),rgba(5,43,82,.9))!important;
          box-shadow:inset 0 0 35px rgba(22,105,183,.12); }
        .athlete-profile::after { content:""; position:absolute; inset:0 0 0 48%; z-index:-1; pointer-events:none; opacity:.55;
          background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 700 180'%3E%3Cpath d='M0 180L110 95 190 125 300 30 390 90 500 0 700 100V180Z' fill='%23125b91' opacity='.55'/%3E%3Cpath d='M0 180L150 120 260 145 390 65 520 100 700 35' fill='none' stroke='%23ff9417' stroke-width='5' opacity='.55'/%3E%3C/svg%3E"); background-size:cover; background-position:center; }
        .athlete-profile > * { position:relative; z-index:1; }
        .athlete-profile h1 { font-size:clamp(24px,2.2vw,34px)!important; line-height:1.12; }
        .athlete-profile > div:first-child { width:104px!important; height:104px!important; border-radius:15px!important; }
        .athlete-stats { display:grid!important; grid-template-columns:repeat(6,minmax(0,1fr))!important; gap:12px!important; margin:0 0 12px!important; }
        .athlete-stats > div { min-width:0; min-height:80px; display:flex; flex-direction:column; justify-content:center; align-items:center;
          background:linear-gradient(145deg,#0b294d,#071a33)!important; border:1px solid var(--cp-border)!important;
          border-radius:13px!important; box-shadow:0 7px 18px rgba(0,0,0,.16); padding:12px!important; }
        .athlete-stats > div > div:first-child { font-size:clamp(22px,1.8vw,30px)!important; }
        .climbpro-page [style*="rgba(255,255,255,0.06)"] { background:linear-gradient(145deg,rgba(8,34,64,.98),rgba(6,25,49,.98))!important;
          border:1px solid var(--cp-border)!important; border-radius:14px!important; box-shadow:0 8px 22px rgba(0,0,0,.13); }
        .climbpro-page table { width:100%; color:#e6eef9; }
        .climbpro-page table thead tr { background:rgba(17,91,157,.32)!important; }
        .climbpro-page th { color:#e7f2ff; font-weight:700; white-space:nowrap; }
        .climbpro-page td,.climbpro-page th { padding:9px 11px!important; border-bottom:1px solid rgba(111,160,207,.15); }
        .climbpro-page button { transition:transform .18s ease,filter .18s ease,box-shadow .18s ease; }
        .climbpro-page button:hover { filter:brightness(1.08); }
        .climbpro-page input { background:#081f3b!important; border-color:var(--cp-border)!important; color:#fff!important; }
        .climbpro-page input::placeholder { color:#829bb8; }
        .athlete-section-title { display:flex; align-items:center; gap:8px; margin:0 0 12px!important; font-size:15px!important; font-weight:800; color:#f4f8ff; }
        .athlete-dashboard > * { min-width:0; }
        /* Dashboard overview: fixed 12-column composition matching the reference. */
        .athlete-dashboard[data-active-section="overview"] { display:grid!important; grid-template-columns:repeat(12,minmax(0,1fr)); gap:12px; align-items:stretch; }
        .athlete-dashboard[data-active-section="overview"] > .athlete-profile,
        .athlete-dashboard[data-active-section="overview"] > #athlete-performance { grid-column:1/-1; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-achievements { display:none!important; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-speed { display:contents!important; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-speed > h3 { grid-column:1/span 3; grid-row:3; align-self:end; margin:0!important; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-speed .speed-summary { grid-column:1/span 3; grid-row:4; display:grid!important; grid-template-columns:1fr!important; gap:8px!important; margin:0!important; align-content:start; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-speed .speed-summary > div { min-height:72px; padding:10px!important; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-speed .speed-chart { display:block!important; grid-column:4/span 6; grid-row:3/span 2; margin:0!important; min-width:0; min-height:250px; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-speed .speed-chart > div { height:260px!important; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-speed .speed-history { display:none!important; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-wellness { display:contents!important; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-wellness > div:first-child { grid-column:1/span 4; grid-row:5/span 2; margin:0!important; min-width:0; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-wellness > div:last-child { grid-column:10/span 3; grid-row:3/span 2; margin:0!important; min-width:0; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-wellness > div > div { height:245px!important; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-climbing { display:contents!important; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-climbing > h3 { display:none!important; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-climbing .climbing-table { grid-column:1/span 5; grid-row:7/span 2; margin:0!important; min-width:0; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-climbing .climbing-combined { grid-column:5/span 4; grid-row:5/span 2; margin:0!important; min-width:0; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-climbing .climbing-grade-detail { display:none!important; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-climbing .climbing-strength { grid-column:6/span 4; grid-row:7/span 2; margin:0!important; min-width:0; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-evaluation { grid-column:9/span 4; grid-row:5/span 2; margin:0!important; min-width:0; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-schedule { grid-column:10/span 3; grid-row:7; margin:0!important; min-width:0; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-certificates { grid-column:10/span 3; grid-row:8; margin:0!important; min-width:0; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-reports { display:none!important; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-evaluation .athlete-evaluation-grid { display:grid; grid-template-columns:1fr!important; }
        .athlete-dashboard[data-active-section="overview"] > #athlete-evaluation .athlete-evaluation-grid > div { padding:13px!important; }
        /* Full-page sidebar destinations. */
        .athlete-dashboard[data-active-section="profile"],
        .athlete-dashboard[data-active-section="training"],
        .athlete-dashboard[data-active-section="evaluation"],
        .athlete-dashboard[data-active-section="reports"],
        .athlete-dashboard[data-active-section="certificates"] { display:block!important; }
        .athlete-dashboard[data-active-section="profile"] > :not(.athlete-profile):not(#athlete-performance):not(#athlete-achievements) { display:none!important; }
        .athlete-dashboard[data-active-section="training"] > :not(.athlete-profile):not(#athlete-speed):not(#athlete-climbing):not(#athlete-schedule) { display:none!important; }
        .athlete-dashboard[data-active-section="evaluation"] > :not(#athlete-evaluation) { display:none!important; }
        .athlete-dashboard[data-active-section="reports"] > :not(.athlete-profile):not(#athlete-performance):not(#athlete-reports) { display:none!important; }
        .athlete-dashboard[data-active-section="certificates"] > :not(.athlete-profile):not(#athlete-certificates) { display:none!important; }
        .athlete-dashboard[data-active-section]:not([data-active-section="overview"]) > .athlete-profile { margin-bottom:16px!important; }
        .athlete-dashboard[data-active-section="training"] > #athlete-speed,
        .athlete-dashboard[data-active-section="training"] > #athlete-climbing,
        .athlete-dashboard[data-active-section="training"] > #athlete-schedule,
        .athlete-dashboard[data-active-section="evaluation"] > #athlete-evaluation { display:block!important; margin:0!important; min-height:320px; }
        .athlete-dashboard[data-active-section="training"] > #athlete-speed .speed-summary { display:grid!important; grid-template-columns:repeat(3,minmax(0,1fr))!important; gap:12px!important; margin-bottom:16px!important; }
        .athlete-dashboard[data-active-section="training"] > #athlete-speed .speed-chart { display:block!important; margin-bottom:18px!important; }
        .athlete-dashboard[data-active-section="training"] > #athlete-speed .speed-chart > div { height:360px!important; }
        .athlete-dashboard[data-active-section="reports"] #athlete-reports { display:block!important; }
        .athlete-dashboard[data-active-section="reports"] #athlete-reports .report-actions { display:flex; flex-wrap:wrap; gap:14px; }
        .athlete-dashboard[data-active-section="reports"] #athlete-reports .report-actions button { min-width:220px; }
        .athlete-dashboard[data-active-section="certificates"] > #athlete-certificates { margin:0!important; }
        @media (max-width:1350px) {
          .athlete-dashboard[data-active-section="evaluation"] > #athlete-evaluation { width:100%; }
          .athlete-dashboard[data-active-section="overview"] { grid-template-columns:repeat(6,minmax(0,1fr)); }
          .athlete-dashboard[data-active-section="overview"] > #athlete-speed > h3 { grid-column:1/span 2; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-speed .speed-summary { grid-column:1/span 2; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-speed .speed-chart { grid-column:3/span 3; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-wellness > div:first-child { grid-column:1/span 3; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-wellness > div:last-child { grid-column:4/span 3; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-climbing .climbing-table { grid-column:1/span 3; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-climbing .climbing-combined,
          .athlete-dashboard[data-active-section="overview"] > #athlete-climbing .climbing-strength { grid-column:4/span 3; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-evaluation,
          .athlete-dashboard[data-active-section="overview"] > #athlete-schedule,
          .athlete-dashboard[data-active-section="overview"] > #athlete-certificates { grid-column:1/-1; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-speed .speed-chart { grid-row:3/span 2; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-wellness > div:last-child { grid-row:5/span 2; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-climbing .climbing-combined { grid-row:7/span 2; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-evaluation { grid-row:9; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-climbing .climbing-table,
          .athlete-dashboard[data-active-section="overview"] > #athlete-climbing .climbing-strength { grid-row:7/span 2; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-schedule { grid-row:10; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-certificates { grid-row:11; }
        }
        @media (max-width:850px) {
          .climbpro-sidebar { width:200px; }
          .climbpro-app-main,.climbpro-app-main.with-sidebar { margin-left:200px; }
          .athlete-stats { grid-template-columns:repeat(3,minmax(0,1fr))!important; }
          .athlete-dashboard[data-active-section="overview"] { display:flex!important; flex-direction:column; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-speed { display:flex!important; flex-direction:column; gap:10px; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-speed .speed-summary { display:grid!important; grid-template-columns:repeat(3,minmax(0,1fr))!important; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-wellness { display:grid!important; grid-template-columns:1fr 1fr; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-climbing { display:flex!important; flex-direction:column; gap:12px; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-climbing .climbing-grade-detail { display:none!important; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-evaluation,
          .athlete-dashboard[data-active-section="overview"] > #athlete-schedule,
          .athlete-dashboard[data-active-section="overview"] > #athlete-certificates { display:block!important; }
        }
        @media (max-width:650px) {
          .climbpro-sidebar { position:relative; width:100%; height:auto; min-height:0; padding:10px; }
          .climbpro-brand { padding:4px 8px 10px; }
          .climbpro-brand-mark { height:36px; }
          .climbpro-brand-mark svg { width:62px; height:36px; }
          .climbpro-brand-name { font-size:20px; }
          .climbpro-brand-sub { font-size:8px; }
          .climbpro-nav { display:flex; overflow-x:auto; gap:5px; margin:10px 0 0; padding-bottom:3px; }
          .climbpro-nav button { flex:0 0 auto; width:auto; padding:9px 11px; font-size:12px; }
          .climbpro-sidebar-status { display:none; }
          .climbpro-app-main,.climbpro-app-main.with-sidebar { margin-left:0; }
          .climbpro-content { padding:10px; }
          .athlete-stats { grid-template-columns:repeat(2,minmax(0,1fr))!important; }
          .athlete-profile { align-items:center!important; gap:12px!important; }
          .athlete-profile > div:first-child { width:76px!important; height:76px!important; }
          .athlete-profile h1 { font-size:21px!important; }
          .athlete-profile::after { opacity:.18; inset:0; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-speed .speed-summary { grid-template-columns:1fr 1fr!important; }
          .athlete-dashboard[data-active-section="overview"] > #athlete-wellness,
          .athlete-dashboard[data-active-section="evaluation"] > #athlete-wellness { grid-template-columns:1fr!important; }
          .athlete-dashboard[data-active-section="training"] > #athlete-speed .speed-summary { grid-template-columns:1fr 1fr!important; }
        }
      `}</style>
      {selectedAtlet && (
        <aside className="climbpro-sidebar">
          <div className="climbpro-brand">
            <div className="climbpro-brand-mark" aria-label="Climb Pro logo">
              <svg viewBox="0 0 100 58" width="86" height="52" role="img" aria-hidden="true">
                <path d="M5 49 L35 9 L48 27 L59 13 L94 49" fill="none" stroke="#ff9417" strokeWidth="4.5" strokeLinejoin="round"/>
                <path d="M28 49 L50 25 L70 49 M43 39 L50 31 L58 39" fill="none" stroke="#ff9417" strokeWidth="3.5" strokeLinejoin="round"/>
              </svg>
            </div>
            <div className="climbpro-brand-name">CICAPORA <span> SPORT CLIMBING</span></div>
            <div className="climbpro-brand-sub">ATHLETE TRAINING SYSTEM</div>
          </div>
          <div className="climbpro-nav">
            {[
              { id: 'overview', icon: '⌂', label: 'Dashboard' },
              { id: 'profile', icon: '♙', label: 'Profil Atlet' },
              { id: 'training', icon: '▦', label: 'Program Latihan' },
              { id: 'evaluation', icon: '⌁', label: 'Evaluasi & Progress' },
              { id: 'reports', icon: '▤', label: 'Laporan' },
              { id: 'certificates', icon: '♧', label: 'Sertifikat' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={activeSection === item.id || (item.id === 'reports' && activeSection === 'reports') ? 'active' : ''}
                onClick={() => {
                  setActiveSection(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                <span className="nav-icon" aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
          <div className="climbpro-sidebar-status"><strong>● System Online</strong>cicaporasportclimbing</div>
        </aside>
      )}
      <div className={`climbpro-app-main ${selectedAtlet ? 'with-sidebar' : 'no-sidebar'}`} >


      <div className="climbpro-content">
        {!selectedAtlet && (
          <h1 style={{ fontSize: '42px', fontWeight: 'bold', textAlign: 'center', marginBottom: '40px' }}>
            Area Atlet
          </h1>
        )}

        {!selectedAtlet && (
          <div>
            {/* Search Box */}
            <div style={{ marginBottom: '30px', maxWidth: '500px', margin: '0 auto 30px' }}>
              <input
                type="text"
                placeholder="🔍 Cari atlet berdasarkan nama..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '14px 20px',
                  borderRadius: '14px',
                  border: '1px solid rgba(255,255,255,0.15)',
                  background: 'rgba(255,255,255,0.08)',
                  color: 'white',
                  fontSize: '16px',
                  outline: 'none'
                }}
              />
            </div>

            {/* Loading List */}
            {loadingList ? (
              <div style={{ textAlign: 'center', padding: '80px 20px' }}>
                <div style={{ fontSize: '40px', marginBottom: '16px' }}>⏳</div>
                <p style={{ color: '#94a3b8', fontSize: '18px' }}>Memuat daftar atlet...</p>
              </div>
            ) : (
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', 
                gap: '18px' 
              }}>
                {filteredAtlets.length === 0 ? (
                  <p style={{ 
                    gridColumn: '1 / -1', 
                    textAlign: 'center', 
                    color: '#94a3b8',
                    padding: '40px 0'
                  }}>
                    {searchTerm ? 'Tidak ada atlet yang cocok dengan pencarian.' : 'Belum ada data atlet.'}
                  </p>
                ) : (
                  filteredAtlets.map((atlet) => (
                    <div
                      key={atlet.id}
                      onClick={() => { setSelectedAtlet(atlet); setActiveSection('overview'); }}
                      style={{
                        background: 'rgba(255,255,255,0.08)',
                        border: '1px solid rgba(56,189,248,0.3)',
                        borderRadius: '16px',
                        overflow: 'hidden',
                        cursor: 'pointer',
                        transition: 'transform 0.2s, box-shadow 0.2s'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-4px)';
                        e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.3)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      {atlet.Foto ? (
                        <img
                          src={atlet.Foto}
                          alt={atlet.Nama}
                          loading="lazy"
                          style={{
                            width: '100%',
                            height: '240px',
                            objectFit: 'cover',
                            objectPosition: 'center top'
                          }}
                        />
                      ) : (
                        <div style={{
                          height: '240px',
                          background: 'rgba(255,255,255,0.05)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#64748b'
                        }}>
                          No Photo
                        </div>
                      )}
                      <div style={{ padding: '12px', textAlign: 'center' }}>
                        <h3 style={{ margin: '0 0 6px 0', fontSize: '15.5px', fontWeight: 'bold' }}>
                          {atlet.Nama}
                        </h3>
                        <p style={{ color: '#94a3b8', margin: 0, fontSize: '13px' }}>
                          {calculateAge(atlet.TanggalLahir)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {selectedAtlet && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '16px' }}>
              <button 
                onClick={() => { setSelectedAtlet(null); setActiveSection('overview'); }} 
                style={{ 
                  padding: '8px 16px', 
                  background: 'transparent', 
                  border: '1px solid #fb923c', 
                  color: '#fb923c', 
                  borderRadius: '10px',
                  cursor: 'pointer'
                }}
              >
                ← Kembali
              </button>
            </div>

            {loadingDetail ? (
              <div style={{ textAlign: 'center', padding: '100px 20px' }}>
                <div style={{ fontSize: '48px', marginBottom: '20px' }}>⏳</div>
                <p style={{ color: '#94a3b8', fontSize: '18px' }}>Memuat data atlet {selectedAtlet.Nama}...</p>
              </div>
            ) : (
              <div className="athlete-detail-layout">
                <main className="athlete-detail-main">
              <div id="athlete-overview" className="athlete-dashboard" data-active-section={activeSection} style={{ 
                background: 'rgba(255,255,255,0.06)', 
                borderRadius: '24px', 
                padding: '28px',
                border: '1px solid rgba(255,255,255,0.08)'
              }}>
                
                {/* ===== HEADER ATLET ===== */}
                <div className="athlete-profile" style={{ 
                  display: 'flex', 
                  alignItems: 'flex-start', 
                  gap: '24px', 
                  marginBottom: '28px',
                  flexWrap: 'wrap'
                }}>
                  <div style={{
                    width: '110px',
                    height: '110px',
                    borderRadius: '20px',
                    background: 'rgba(255,255,255,0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '48px',
                    overflow: 'hidden',
                    flexShrink: 0
                  }}>
                    {selectedAtlet.Foto ? (
                      <img 
                        src={selectedAtlet.Foto} 
                        alt={selectedAtlet.Nama}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <span>🏋️</span>
                    )}
                  </div>

                  <div style={{ flex: 1, minWidth: '220px' }}>
                    <h1 style={{ 
                      fontSize: '32px', 
                      fontWeight: 'bold', 
                      margin: '0 0 6px 0',
                      color: 'white'
                    }}>
                      {selectedAtlet.Nama}
                    </h1>

                    <p style={{ 
                      color: '#f87171', 
                      fontSize: '15px', 
                      margin: '0 0 12px 0',
                      fontWeight: '500'
                    }}>
                      {selectedAtlet.Level || 'Atlet'} • {selectedAtlet.JenisKelamin || '-'}
                    </p>

                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '8px' }}>
                      <span style={{
                        background: 'rgba(248,113,113,0.15)',
                        color: '#f87171',
                        padding: '5px 14px',
                        borderRadius: '20px',
                        fontSize: '13px',
                        fontWeight: '500'
                      }}>
                        Umur: {calculateAge(selectedAtlet.TanggalLahir)}
                      </span>
                      <span style={{
                        background: 'rgba(56,189,248,0.15)',
                        color: '#38bdf8',
                        padding: '5px 14px',
                        borderRadius: '20px',
                        fontSize: '13px',
                        fontWeight: '500'
                      }}>
                        Data Real-time
                      </span>
                    </div>
                  </div>

                  <div>
                    <button 
                      onClick={downloadPDF} 
                      style={{ 
                        padding: '12px 24px', 
                        background: '#38bdf8', 
                        color: 'white', 
                        border: 'none', 
                        borderRadius: '12px', 
                        fontWeight: 'bold',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      📄 Unduh Laporan PDF
                    </button>
                  </div>
                </div>

                {/* ===== 6 KARTU STATISTIK ===== */}
                <div id="athlete-performance" className="athlete-stats" style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                  gap: '14px',
                  marginBottom: '30px'
                }}>
                  <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: '16px', padding: '20px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#f87171' }}>{totalSesi}</div>
                    <div style={{ fontSize: '13px', color: '#94a3b8', marginTop: '4px' }}>Total Sesi</div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: '16px', padding: '20px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#f87171' }}>{bestGrade}</div>
                    <div style={{ fontSize: '13px', color: '#94a3b8', marginTop: '4px' }}>Best Grade</div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: '16px', padding: '20px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#f87171' }}>{rataRataGrade}</div>
                    <div style={{ fontSize: '13px', color: '#94a3b8', marginTop: '4px' }}>Rata-rata Grade</div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: '16px', padding: '20px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#f87171' }}>{sesiBulanIni}</div>
                    <div style={{ fontSize: '13px', color: '#94a3b8', marginTop: '4px' }}>Sesi Bulan Ini</div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: '16px', padding: '20px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#f87171' }}>{totalJam}</div>
                    <div style={{ fontSize: '13px', color: '#94a3b8', marginTop: '4px' }}>Total Jam Latihan</div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: '16px', padding: '20px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#f87171' }}>{highGradeRate}</div>
                    <div style={{ fontSize: '13px', color: '#94a3b8', marginTop: '4px' }}>High Grade Rate</div>
                  </div>
                </div>

                {/* Prestasi */}
                {atletPrestasi.length > 0 && (
                  <div id="athlete-achievements" style={{ marginBottom: '30px' }}>
                    <h3 className="athlete-section-title" style={{ marginBottom: '16px', color: '#22c55e' }}>🏆 Prestasi Atlet</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
                      {atletPrestasi.map(p => (
                        <div key={p.id} style={{ background: 'rgba(34,197,94,0.1)', padding: '14px 16px', borderRadius: '12px', border: '1px solid #22c55e', fontSize: '14px' }}>
                          <strong>{p.JenisKejuaraan}</strong><br />
                          <small>{p.Tanggal} • {p.katagori} • {p.Lokasi}</small><br />
                          <span style={{ color: '#86efac', fontWeight: 'bold' }}>{p.Medali}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ==================== SPEED CLIMBING SECTION (BARU) ==================== */}
                <div id="athlete-speed" style={{ marginTop: '30px', marginBottom: '30px' }}>
                  <h3 className="athlete-section-title" style={{ color: '#f97316', marginBottom: '16px' }}>⚡ Progres Speed Climbing</h3>

                  {speedLogs.length === 0 ? (
                    <div style={{ background: 'rgba(255,255,255,0.06)', padding: '24px', borderRadius: '16px', textAlign: 'center' }}>
                      <p>Belum ada data sesi Speed Climbing.</p>
                    </div>
                  ) : (
                    <>
                      {/* Kartu Statistik Speed */}
                      <div className="speed-summary" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '14px', marginBottom: '24px' }}>
                        <div style={{ background: 'rgba(249,115,22,0.1)', borderRadius: '16px', padding: '20px', textAlign: 'center', border: '1px solid rgba(249,115,22,0.3)' }}>
                          <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#fb923c' }}>
                            {personalBest ? personalBest.toFixed(2) + 's' : '-'}
                          </div>
                          <div style={{ fontSize: '13px', color: '#94a3b8', marginTop: '4px' }}>Personal Best</div>
                        </div>
                        <div style={{ background: 'rgba(249,115,22,0.1)', borderRadius: '16px', padding: '20px', textAlign: 'center', border: '1px solid rgba(249,115,22,0.3)' }}>
                          <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#fb923c' }}>
                            {avgBestTime ? avgBestTime + 's' : '-'}
                          </div>
                          <div style={{ fontSize: '13px', color: '#94a3b8', marginTop: '4px' }}>Rata-rata Best Time</div>
                        </div>
                        <div style={{ background: 'rgba(249,115,22,0.1)', borderRadius: '16px', padding: '20px', textAlign: 'center', border: '1px solid rgba(249,115,22,0.3)' }}>
                          <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#fb923c' }}>{speedLogs.length}</div>
                          <div style={{ fontSize: '13px', color: '#94a3b8', marginTop: '4px' }}>Total Sesi Speed</div>
                        </div>
                      </div>

                      {/* Tabel Riwayat Speed */}
                      <div className="speed-history" style={{ background: 'rgba(255,255,255,0.06)', padding: '20px', borderRadius: '16px', marginBottom: '24px', overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                          <thead>
                            <tr style={{ background: 'rgba(249,115,22,0.2)' }}>
                              <th style={{ padding: '10px', textAlign: 'left' }}>Tanggal</th>
                              <th>Best Time</th>
                              <th>Jumlah Percobaan</th>
                              <th>Catatan</th>
                            </tr>
                          </thead>
                          <tbody>
                            {speedLogs.map((log) => (
                              <tr key={log.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                                <td style={{ padding: '10px' }}>{new Date(log.session_date).toLocaleDateString('id-ID')}</td>
                                <td style={{ fontWeight: 'bold', color: '#fb923c' }}>{log.best_time.toFixed(2)}s</td>
                                <td>{Array.isArray(log.times) ? log.times.length : '-'}</td>
                                <td style={{ color: '#94a3b8' }}>{log.notes || '-'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Grafik Tren Best Time */}
                      <div className="speed-chart" ref={speedChartRef} style={{ background: 'rgba(255,255,255,0.06)', padding: '24px', borderRadius: '16px' }}>
                        <h4 style={{ marginBottom: '16px' }}>📈 Tren Best Time Speed Climbing</h4>
                        <div style={{ height: '320px' }}>
                          <Line data={speedChartData} options={speedChartOptions} />
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Chart Energy & Fatigue + Radar */}
                <div id="athlete-wellness" className="athlete-chart-grid" style={{ display: 'flex', flexDirection: 'column', gap: '30px', marginBottom: '40px' }} >
                  <div ref={lineRef} style={{ background: 'rgba(255,255,255,0.06)', padding: '20px', borderRadius: '16px', width: '100%' }}>
                    <h3>Tren Energy & Fatigue</h3>
                    <div style={{ height: '300px' }}>
                      {atletSessions.length > 0 ? <Line data={lineData} options={lineOptions} /> : <p>Belum ada data</p>}
                    </div>
                  </div>

                  <div ref={radarRef} style={{ background: 'rgba(255,255,255,0.06)', padding: '20px', borderRadius: '16px', width: '100%' }}>
                    <h3>8 Unsur Kebugaran Jasmani</h3>
                    <div style={{ height: '320px' }}>
                      {totalSessions > 0 ? <Radar data={radarData} options={radarOptions} /> : <p>Belum ada data</p>}
                    </div>
                  </div>
                </div>

                {/* Progres Panjat Tebing */}
                <div id="athlete-climbing" style={{ marginTop: '30px' }}>
                  <h3 className="athlete-section-title" style={{ color: '#3b82f6', marginBottom: '16px' }}>🧗 Progres Latihan Panjat Tebing Detail</h3>

                  {atletClimbing.length === 0 ? (
                    <div style={{ background: 'rgba(255,255,255,0.06)', padding: '24px', borderRadius: '16px', textAlign: 'center' }}>
                      <p>Belum ada data progres panjat tebing.</p>
                    </div>
                  ) : (
                    <>
                      <div className="climbing-table" style={{ background: 'rgba(255,255,255,0.06)', padding: '20px', borderRadius: '16px', marginBottom: '24px', overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                          <thead>
                            <tr style={{ background: 'rgba(59,130,246,0.2)' }}>
                              <th style={{ padding: '8px' }}>Minggu</th>
                              <th>Grade</th>
                              <th>Volume</th>
                              <th>Sends</th>
                              <th>Finger (s)</th>
                              <th>Pull-up (kg)</th>
                              <th>Core (s)</th>
                              <th>Endurance</th>
                            </tr>
                          </thead>
                          <tbody>
                            {atletClimbing.map((c, i) => (
                              <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                                <td style={{ padding: '8px', fontWeight: 'bold' }}>{c.minggu}</td>
                                <td><strong style={{ color: '#3b82f6' }}>{c.grade}</strong></td>
                                <td>{c.volumeClimbing}</td>
                                <td>{c.sends}</td>
                                <td>{c.fingerHang20mm}</td>
                                <td>{c.weightedPullupKg}</td>
                                <td>{c.corePlankSec}</td>
                                <td>{c.enduranceArcMin} min</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="climbing-combined" ref={combinedChartRef} style={{ background: 'rgba(255,255,255,0.06)', padding: '24px', borderRadius: '16px', marginBottom: '24px' }}>
                        <h4 style={{ marginBottom: '16px' }}>📈 Progress Grade Maksimal & Volume</h4>
                        <div style={{ height: '380px' }}>
                          <Bar data={combinedChartData} options={combinedChartOptions} />
                        </div>
                      </div>

                      <div className="climbing-grade-detail" ref={climbingRef} style={{ background: 'rgba(255,255,255,0.06)', padding: '24px', borderRadius: '16px', marginBottom: '24px' }}>
                        <h4>Progres Grade Maksimal (Detail)</h4>
                        <div style={{ height: '320px' }}>
                          <Line data={gradeChartData} options={gradeOptions} />
                        </div>
                      </div>

                      <div className="climbing-strength" ref={strengthChartRef} style={{ background: 'rgba(255,255,255,0.06)', padding: '24px', borderRadius: '16px' }}>
                        <h4>Kekuatan Jari & Pulling Strength</h4>
                        <div style={{ height: '320px' }}>
                          <Line data={strengthChartData} options={strengthOptions} />
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Evaluasi Mingguan */}
                <div id="athlete-evaluation" style={{ marginTop: '30px' }}>
                  <h3 className="athlete-section-title" style={{ color: '#a855f7', marginBottom: '16px' }}>📊 Evaluasi 2 Minggu Terakhir</h3>
                  {weeklyEvaluation.length === 0 ? (
                    <div style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(168,85,247,.3)', borderRadius: '16px', padding: '24px', color: '#a9bdd5' }}>
                      Belum ada data evaluasi mingguan untuk atlet ini.
                    </div>
                  ) : (
                    <div className="athlete-evaluation-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }} >
                      {weeklyEvaluation.map((evalWeek, i) => (
                        <div key={i} style={{
                          background: 'rgba(255,255,255,0.06)',
                          padding: '20px',
                          borderRadius: '16px',
                          border: '1px solid rgba(168, 85, 247, 0.3)'
                        }}>
                          <h4 style={{ color: '#c084fc', marginBottom: '12px' }}>Minggu {evalWeek.minggu}</h4>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '14px' }}>
                            <p><strong>Grade:</strong> <span style={{ color: '#a855f7' }}>{evalWeek.grade}</span></p>
                            <p><strong>Volume:</strong> {evalWeek.volume}</p>
                            <p><strong>Sends:</strong> {evalWeek.sends}</p>
                            <p><strong>Finger Hang:</strong> {evalWeek.fingerHang}s</p>
                            <p><strong>Pull-up:</strong> {evalWeek.pullUp}kg</p>
                            <p><strong>Energy Avg:</strong> {evalWeek.energyAvg.toFixed(1)}/10</p>
                          </div>
                          {evalWeek.improvement !== 0 && (
                            <p style={{ marginTop: '12px', color: evalWeek.improvement > 0 ? '#22c55e' : '#ef4444', fontWeight: 'bold' }}>
                              {evalWeek.improvement > 0 ? '↑' : '↓'} Improvement: {evalWeek.improvement.toFixed(1)} grade
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Jadwal Latihan Mendatang */}
                <div id="athlete-schedule" style={{ marginTop: '30px' }}>
                  <h3 className="athlete-section-title" style={{ color: '#eab308' }}>📅 Jadwal Latihan Mendatang</h3>
                  <div style={{ background: 'rgba(255,255,255,0.06)', padding: '24px', borderRadius: '16px' }}>
                    {upcomingTrainings.length === 0 ? (
                      <p>Belum ada jadwal mendatang untuk atlet ini.</p>
                    ) : (
                      <div style={{ display: 'grid', gap: '12px' }}>
                        {upcomingTrainings.map((u, i) => (
                          <div key={i} style={{ background: 'rgba(234,179,8,0.1)', padding: '14px', borderRadius: '10px', border: '1px solid #eab308' }}>
                            <strong>{u.tanggal}</strong> — {u.jenis_sesi}<br />
                            Lokasi: {u.lokasi || '-'}<br />
                            {u.catatan && <small style={{ color: '#94a3b8' }}>{u.catatan}</small>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Sertifikat */}
                <div id="athlete-certificates" style={{ marginTop: '30px' }}>
                  <h3 className="athlete-section-title" style={{ color: '#22c55e', marginBottom: '16px' }}>📜 Sertifikat Atlet</h3>
                  {certificates.length === 0 ? (
                    <div style={{ background: 'rgba(255,255,255,0.06)', padding: '24px', borderRadius: '16px', textAlign: 'center' }}>
                      <p style={{ color: '#94a3b8' }}>Belum ada sertifikat.</p>
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                      {certificates.map((cert) => (
                        <div key={cert.id} style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid #22c55e', borderRadius: '16px', padding: '20px' }}>
                          <h4 style={{ margin: '0 0 8px 0', color: '#86efac' }}>{cert.certificate_name}</h4>
                          <p style={{ fontSize: '13px', color: '#94a3b8', marginBottom: '12px' }}>
                            Di-upload: {new Date(cert.uploaded_at).toLocaleDateString('id-ID')}
                          </p>
                          <button onClick={() => downloadCertificate(cert.file_url, cert.certificate_name)} style={{ width: '100%', padding: '12px', background: '#22c55e', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold' }}>
                            📥 Download Sertifikat
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Laporan Atlet: halaman penuh dengan ringkasan dan aksi PDF */}
                <section id="athlete-reports" style={{ marginTop: '30px' }}>
                  <h3 className="athlete-section-title" style={{ color: '#38bdf8', marginBottom: '16px' }}>📄 Laporan Performa Atlet</h3>
                  <div style={{ background: 'rgba(255,255,255,0.06)', padding: '24px', borderRadius: '16px', marginBottom: '16px' }}>
                    <p style={{ color: '#a9bdd5', marginTop: 0 }}>Ringkasan laporan berdasarkan data latihan yang tersimpan untuk atlet ini.</p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: '12px' }}>
                      {[
                        ['Total Sesi', String(totalSesi)],
                        ['Best Grade', bestGrade],
                        ['Rata-rata Grade', rataRataGrade],
                        ['Energy Avg', `${avgEnergy}/10`],
                        ['Fatigue Avg', `${avgFatigue}/10`],
                        ['Total Jam', totalJam],
                      ].map(([label, value]) => (
                        <div key={label} style={{ background: 'rgba(7,35,66,.9)', border: '1px solid rgba(92,157,218,.24)', borderRadius: '12px', padding: '16px' }}>
                          <div style={{ color: '#9db4cf', fontSize: '12px', marginBottom: '6px' }}>{label}</div>
                          <strong style={{ color: '#fff', fontSize: '22px' }}>{value}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="report-actions">
                    <button onClick={downloadPDF} style={{ padding: '13px 22px', background: 'linear-gradient(100deg,#ff9b18,#b95712)', color: 'white', border: '0', borderRadius: '11px', fontWeight: '800', cursor: 'pointer' }}>📥 Unduh Laporan PDF</button>
                  </div>
                </section>
              </div>
                </main>
              </div>
            )}
          </div>
        )}
      </div>
      </div>
    </div>
  );
}