'use client';

import React, { useState, useEffect } from 'react';

interface CountdownTimerProps {
  targetDate: string;
  themeStyle?: 'editorial' | 'botanical' | 'royal' | 'celestial';
}

export default function CountdownTimer({ targetDate, themeStyle = 'editorial' }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isPassed: false,
  });

  useEffect(() => {
    function calculate() {
      const target = new Date(targetDate).getTime();
      const now = new Date().getTime();
      const difference = target - now;

      if (difference <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, isPassed: true });
        return;
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);

      setTimeLeft({ days, hours, minutes, seconds, isPassed: false });
    }

    calculate();
    const interval = setInterval(calculate, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  const getStyle = () => {
    switch (themeStyle) {
      case 'botanical':
        return {
          card: 'bg-[#EAEFE9] border-[#C8D4C9] text-[#1D2B20]',
          number: 'text-[#3D5A45] font-cormorant',
          label: 'text-[#3D5A45]',
        };
      case 'royal':
        return {
          card: 'bg-[#1F1610] border-[#D4AF37]/40 text-[#F5EDE1]',
          number: 'text-[#D4AF37] font-cinzel',
          label: 'text-[#D4AF37]/80',
        };
      case 'celestial':
        return {
          card: 'bg-[#111A2E]/80 border-[#E6C687]/30 text-[#F8FAFC] backdrop-blur-xl',
          number: 'text-[#E6C687] font-playfair',
          label: 'text-slate-300',
        };
      case 'editorial':
      default:
        return {
          card: 'bg-[#FFFFFF] border-[#E5DDD0] text-[#1A1714]',
          number: 'text-[#8C6239] font-bodoni',
          label: 'text-[#6B5F52]',
        };
    }
  };

  const style = getStyle();

  const items = [
    { label: 'Hari', value: timeLeft.days },
    { label: 'Jam', value: timeLeft.hours },
    { label: 'Menit', value: timeLeft.minutes },
    { label: 'Detik', value: timeLeft.seconds },
  ];

  return (
    <div className="w-full max-w-md mx-auto my-6">
      <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
        {items.map((item, idx) => (
          <div
            key={idx}
            className={`p-3 rounded-2xl border text-center flex flex-col items-center justify-center transition-transform hover:scale-105 ${style.card}`}
          >
            <span className={`text-2xl sm:text-3xl font-bold tracking-tight ${style.number}`}>
              {String(item.value).padStart(2, '0')}
            </span>
            <span className={`text-[10px] sm:text-xs uppercase tracking-wider font-medium mt-1 ${style.label}`}>
              {item.label}
            </span>
          </div>
        ))}
      </div>
      {timeLeft.isPassed && (
        <p className="text-center text-xs mt-3 text-amber-700 italic font-medium">
          Momen bahagia telah berlangsung atau sedang berbahagia hari ini!
        </p>
      )}
    </div>
  );
}

