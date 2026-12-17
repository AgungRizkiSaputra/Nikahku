'use client';

import React from 'react';
import { MailOpen, Crown, Flower2, Moon } from 'lucide-react';

interface OpeningCoverProps {
  groomNickname: string;
  brideNickname: string;
  guestName?: string;
  eventDate?: string;
  venueName?: string;
  themeStyle: 'editorial' | 'botanical' | 'royal' | 'celestial';
  onOpen: () => void;
}

export default function OpeningCover({
  groomNickname,
  brideNickname,
  guestName,
  eventDate,
  venueName,
  themeStyle,
  onOpen,
}: OpeningCoverProps) {
  const formattedDate = eventDate
    ? new Date(eventDate).toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'Save The Date';

  // 1. LUMIÈRE EDITORIAL: Warm Ivory (#FAF7F2), Pure White (#FFFFFF), Bronze Brown (#8C6239)
  if (themeStyle === 'editorial') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#FAF7F2]/95 backdrop-blur-md">
        <div className="max-w-md w-full bg-[#FFFFFF] border border-[#DFD5C7] p-8 sm:p-12 shadow-xl relative">
          <div className="flex items-center justify-between border-b border-[#E5DDD0] pb-4 mb-8">
            <span className="text-[10px] tracking-[0.25em] uppercase text-[#8C6239] font-semibold">
              Édition No. 01
            </span>
            <span className="text-[10px] tracking-[0.25em] uppercase text-[#6B5F52]">
              Undangan Resmi
            </span>
          </div>

          <div className="text-center space-y-6">
            <div className="w-16 h-16 mx-auto border border-[#8C6239] flex items-center justify-center text-[#8C6239] font-bodoni text-xl italic bg-[#FAF7F2]">
              {groomNickname[0]} &amp; {brideNickname[0]}
            </div>

            <div className="space-y-2">
              <span className="text-[10px] uppercase tracking-[0.35em] text-[#8C6239] font-semibold block">
                The Wedding Celebration of
              </span>
              <h1 className="text-4xl sm:text-5xl font-bodoni font-normal text-[#1A1714] tracking-tight leading-none">
                {groomNickname} <span className="italic font-normal text-[#8C6239]">&amp;</span> {brideNickname}
              </h1>
            </div>

            <div className="p-5 bg-[#FAF7F2] border border-[#E5DDD0] text-center space-y-1">
              <span className="text-[10px] uppercase tracking-[0.2em] text-[#6B5F52] block">
                Kepada Yang Terhormat
              </span>
              <p className="text-base font-bodoni font-semibold text-[#1A1714]">
                {guestName || 'Bapak / Ibu / Saudara/i'}
              </p>
            </div>

            <div className="text-xs text-[#6B5F52] space-y-1">
              <p className="font-medium text-[#1A1714]">{formattedDate}</p>
              <p>{venueName || 'Semarang, Indonesia'}</p>
            </div>

            <button
              onClick={onOpen}
              className="w-full py-4 px-6 bg-[#8C6239] hover:bg-[#724E2C] text-white text-[11px] uppercase tracking-[0.25em] transition-colors duration-300 flex items-center justify-center gap-2.5 cursor-pointer font-semibold"
            >
              <MailOpen className="w-4 h-4" />
              <span>Buka Undangan</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. BOTANICAL GARDEN: Warm Linen (#F7F5F0), Soft Sage (#EAEFE9), Sage Forest (#3D5A45)
  if (themeStyle === 'botanical') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#EAEFE9]/95 backdrop-blur-md">
        <div className="max-w-md w-full bg-[#F7F5F0] border border-[#C8D4C9] rounded-t-[140px] rounded-b-2xl p-8 sm:p-11 shadow-xl relative text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#EAEFE9] border border-[#C8D4C9] text-[10px] uppercase tracking-[0.2em] font-semibold text-[#3D5A45] mb-6 mt-2">
            <Flower2 className="w-3.5 h-3.5" />
            <span>Botanical Conservatory</span>
          </div>

          <div className="space-y-4">
            <p className="font-script text-3xl text-[#3D5A45]">The Wedding of</p>
            <h1 className="text-4xl sm:text-5xl font-cormorant font-normal text-[#1D2B20] tracking-wide">
              {groomNickname} <span className="italic text-[#3D5A45]">&amp;</span> {brideNickname}
            </h1>

            <div className="py-2">
              <div className="p-4 rounded-xl bg-[#EAEFE9] border border-[#C8D4C9]">
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#3D5A45] font-semibold block mb-1">
                  Kepada Yang Terhormat
                </span>
                <p className="text-lg font-cormorant font-bold text-[#1D2B20]">
                  {guestName || 'Tamu Undangan Istimewa'}
                </p>
              </div>
            </div>

            <div className="text-xs text-[#3D5A45] space-y-1">
              <p className="font-semibold text-[#1D2B20]">{formattedDate}</p>
              <p>{venueName || 'The Botanical Glass House'}</p>
            </div>

            <button
              onClick={onOpen}
              className="w-full py-3.5 px-6 rounded-full bg-[#3D5A45] hover:bg-[#2E4635] text-white text-xs uppercase tracking-[0.2em] font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              <MailOpen className="w-4 h-4" />
              <span>Buka Undangan</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. KERATON ROYAL HERITAGE: Velvet Espresso (#140E0A), Dark Mahogany (#1F1610), Gold (#D4AF37)
  if (themeStyle === 'royal') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#140E0A]/95 backdrop-blur-md">
        <div className="max-w-md w-full bg-[#1F1610] border-2 border-[#D4AF37]/60 p-2 shadow-2xl relative">
          <div className="border border-[#D4AF37]/30 p-7 sm:p-10 text-center space-y-6">
            <div className="w-12 h-12 mx-auto border border-[#D4AF37]/50 flex items-center justify-center text-[#D4AF37]">
              <Crown className="w-5 h-5" />
            </div>

            <div className="space-y-2">
              <span className="text-[10px] font-cinzel uppercase tracking-[0.35em] text-[#D4AF37] block">
                Pawiwahan Ageng
              </span>
              <h1 className="text-3xl sm:text-4xl font-cinzel font-bold text-[#F5EDE1] tracking-wider leading-tight">
                {groomNickname} <span className="text-[#D4AF37]">&amp;</span> {brideNickname}
              </h1>
            </div>

            <div className="p-4 bg-[#140E0A] border border-[#D4AF37]/30">
              <span className="text-[10px] font-cinzel uppercase tracking-[0.2em] text-[#D4AF37]/80 block mb-1">
                Katur Dhumateng
              </span>
              <p className="text-base font-cinzel font-semibold text-[#F5EDE1]">
                {guestName || 'Para Rawuh Kinurmatan'}
              </p>
            </div>

            <div className="text-xs text-[#F5EDE1]/80 font-serif space-y-1">
              <p>{formattedDate}</p>
              <p className="text-[#D4AF37]">{venueName || 'Pendhapa Ageng Keraton'}</p>
            </div>

            <button
              onClick={onOpen}
              className="w-full py-3.5 px-6 bg-[#D4AF37] hover:bg-[#C39E2B] text-[#140E0A] font-cinzel text-xs uppercase tracking-[0.2em] font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <MailOpen className="w-4 h-4" />
              <span>Buka Undangan</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 4. MIDNIGHT CELESTIAL: Midnight Navy (#090E1A), Sapphire Glass (#111A2E), Champagne Gold (#E6C687)
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090E1A]/95 backdrop-blur-md">
      <div className="max-w-md w-full bg-[#111A2E]/90 border border-[#E6C687]/35 rounded-2xl p-8 sm:p-10 shadow-2xl relative text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#090E1A] border border-[#E6C687]/30 text-[10px] uppercase tracking-[0.25em] text-[#E6C687] font-medium mb-6">
          <Moon className="w-3.5 h-3.5" />
          <span>Midnight Celestial</span>
        </div>

        <div className="space-y-5">
          <div className="space-y-1">
            <span className="text-[10px] uppercase tracking-[0.3em] text-slate-400 block">
              Written in the Stars
            </span>
            <h1 className="text-4xl sm:text-5xl font-playfair font-normal text-[#F8FAFC] tracking-tight">
              {groomNickname} <span className="italic text-[#E6C687]">&amp;</span> {brideNickname}
            </h1>
          </div>

          <div className="p-4 rounded-xl bg-[#090E1A]/80 border border-[#E6C687]/25">
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#E6C687]/80 block mb-1">
              Special Invitation For
            </span>
            <p className="text-base font-playfair font-semibold text-[#F8FAFC]">
              {guestName || 'Honored Guest'}
            </p>
          </div>

          <div className="text-xs text-slate-300 space-y-1">
            <p className="text-[#E6C687] font-medium">{formattedDate}</p>
            <p>{venueName || 'Skyline Observatory'}</p>
          </div>

          <button
            onClick={onOpen}
            className="w-full py-3.5 px-6 rounded-xl bg-[#E6C687] hover:bg-[#D6B472] text-[#090E1A] text-xs uppercase tracking-[0.2em] font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <MailOpen className="w-4 h-4" />
            <span>Buka Undangan</span>
          </button>
        </div>
      </div>
    </div>
  );
}
