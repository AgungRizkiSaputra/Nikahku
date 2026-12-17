'use client';

import React, { useState } from 'react';
import { Invitation } from '@/types';
import CountdownTimer from '../shared/CountdownTimer';
import GiftSection from '../shared/GiftSection';
import RsvpSection from '../shared/RsvpSection';
import WishesSection from '../shared/WishesSection';
import { Calendar, Clock, MapPin, ExternalLink } from 'lucide-react';
import { InstagramIcon } from '@/components/common/Icons';

interface LayoutProps {
  invitation: Invitation;
  guestName?: string;
}

export default function EditorialLayout({ invitation, guestName }: LayoutProps) {
  const content = invitation.content;
  const [activePhoto, setActivePhoto] = useState<string | null>(null);

  if (!content) return null;

  const formattedDate = invitation.event_date
    ? new Date(invitation.event_date).toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    : 'Save The Date';

  return (
    <article className="min-h-screen bg-[#FFFFFF] text-[#1A1714] font-sans antialiased selection:bg-[#8C6239] selection:text-white">
      {/* 1. PARISIAN EDITORIAL MASTHEAD */}
      <header className="bg-[#FAF7F2] border-b border-[#E5DDD0]">
        <div className="max-w-5xl mx-auto px-6 sm:px-10 py-6 flex items-center justify-between border-b border-[#E5DDD0] text-[10px] uppercase tracking-[0.25em] text-[#8C6239] font-semibold">
          <span>MAVENA Édition</span>
          <span>{formattedDate}</span>
        </div>

        <div className="max-w-5xl mx-auto px-6 sm:px-10 py-20 sm:py-28 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6 text-left">
            <p className="text-[11px] uppercase tracking-[0.35em] text-[#8C6239] font-semibold">
              The Wedding Celebration of
            </p>
            <h1 className="text-5xl sm:text-7xl font-bodoni font-normal text-[#1A1714] leading-[0.95] tracking-tight">
              {content.groom_nickname}
              <span className="block italic text-[#8C6239] font-normal my-1">&amp;</span>
              {content.bride_nickname}
            </h1>

            {content.quote && (
              <blockquote className="pt-4 border-t border-[#E5DDD0] max-w-lg">
                <p className="font-bodoni italic text-base sm:text-lg text-[#4A4239] leading-relaxed">
                  &ldquo;{content.quote}&rdquo;
                </p>
                {content.quote_source && (
                  <cite className="block not-italic mt-2 text-[10px] uppercase tracking-[0.25em] text-[#8C6239] font-semibold">
                    {content.quote_source}
                  </cite>
                )}
              </blockquote>
            )}

            {invitation.event_date && (
              <div className="pt-2">
                <CountdownTimer targetDate={invitation.event_date} themeStyle="editorial" />
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="aspect-[3/4] bg-[#FFFFFF] p-3 border border-[#DFD5C7] shadow-sm">
              <img
                src={
                  invitation.gallery?.[0]?.image_url ||
                  content.bride_photo ||
                  'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&auto=format&fit=crop&q=80'
                }
                alt={`${content.groom_nickname} & ${content.bride_nickname}`}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </header>

      {/* 2. CHAPTER I — MEMPELAI */}
      <section className="py-24 px-6 sm:px-10 max-w-5xl mx-auto border-b border-[#E5DDD0]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-16 pb-4 border-b border-[#E5DDD0]">
          <div>
            <span className="text-[10px] uppercase tracking-[0.3em] text-[#8C6239] font-semibold block mb-1">
              Chapter I
            </span>
            <h2 className="text-3xl sm:text-4xl font-bodoni text-[#1A1714]">
              Kedua Mempelai
            </h2>
          </div>
          <p className="text-xs text-[#6B5F52] max-w-sm">
            Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, kami bermaksud menyelenggarakan pernikahan kami.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          {/* Groom */}
          <div className="space-y-5">
            <div className="aspect-[4/5] bg-[#FAF7F2] p-2.5 border border-[#E5DDD0]">
              <img
                src={
                  content.groom_photo ||
                  'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=800&auto=format&fit=crop&q=80'
                }
                alt={content.groom_name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="space-y-1.5">
              <span className="text-[10px] uppercase tracking-[0.25em] text-[#8C6239] font-semibold">
                Mempelai Pria
              </span>
              <h3 className="text-2xl font-bodoni font-bold text-[#1A1714]">
                {content.groom_name}
              </h3>
              <p className="text-xs text-[#6B5F52] leading-relaxed">
                Putra dari {content.groom_father} &amp; {content.groom_mother}
              </p>
              {content.groom_instagram && (
                <a
                  href={`https://instagram.com/${content.groom_instagram}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-[#8C6239] hover:underline pt-1"
                >
                  <InstagramIcon className="w-3.5 h-3.5" />
                  <span>@{content.groom_instagram}</span>
                </a>
              )}
            </div>
          </div>

          {/* Bride */}
          <div className="space-y-5 md:mt-12">
            <div className="aspect-[4/5] bg-[#FAF7F2] p-2.5 border border-[#E5DDD0]">
              <img
                src={
                  content.bride_photo ||
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80'
                }
                alt={content.bride_name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="space-y-1.5">
              <span className="text-[10px] uppercase tracking-[0.25em] text-[#8C6239] font-semibold">
                Mempelai Wanita
              </span>
              <h3 className="text-2xl font-bodoni font-bold text-[#1A1714]">
                {content.bride_name}
              </h3>
              <p className="text-xs text-[#6B5F52] leading-relaxed">
                Putri dari {content.bride_father} &amp; {content.bride_mother}
              </p>
              {content.bride_instagram && (
                <a
                  href={`https://instagram.com/${content.bride_instagram}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-[#8C6239] hover:underline pt-1"
                >
                  <InstagramIcon className="w-3.5 h-3.5" />
                  <span>@{content.bride_instagram}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. CHAPTER II — RANGKAIAN ACARA */}
      {content.events && content.events.length > 0 && (
        <section className="py-24 px-6 sm:px-10 bg-[#FAF7F2] border-b border-[#E5DDD0]">
          <div className="max-w-5xl mx-auto">
            <div className="mb-14 pb-4 border-b border-[#E5DDD0]">
              <span className="text-[10px] uppercase tracking-[0.3em] text-[#8C6239] font-semibold block mb-1">
                Chapter II
              </span>
              <h2 className="text-3xl sm:text-4xl font-bodoni text-[#1A1714]">
                Waktu &amp; Tempat Acara
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {content.events.map((ev, idx) => (
                <div
                  key={ev.id}
                  className="bg-[#FFFFFF] border border-[#E5DDD0] p-8 space-y-5 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-[#E5DDD0] pb-3">
                      <span className="text-[10px] uppercase tracking-[0.25em] text-[#8C6239] font-semibold">
                        Acara 0{idx + 1}
                      </span>
                      <span className="text-xs font-medium text-[#6B5F52]">{ev.timezone}</span>
                    </div>
                    <h3 className="text-2xl font-bodoni font-bold text-[#1A1714]">{ev.title}</h3>
                    <div className="space-y-2.5 text-xs text-[#4A4239]">
                      <div className="flex items-center gap-2.5">
                        <Calendar className="w-4 h-4 text-[#8C6239] shrink-0" />
                        <span>
                          {new Date(ev.date).toLocaleDateString('id-ID', {
                            weekday: 'long',
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Clock className="w-4 h-4 text-[#8C6239] shrink-0" />
                        <span>
                          {ev.startTime} — {ev.endTime} {ev.timezone}
                        </span>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <MapPin className="w-4 h-4 text-[#8C6239] shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold text-[#1A1714]">{ev.venueName}</p>
                          <p className="text-[#6B5F52] mt-0.5">{ev.address}</p>
                        </div>
                      </div>
                    </div>
                    {ev.notes && (
                      <p className="text-[11px] italic text-[#6B5F52] border-t border-[#E5DDD0] pt-3">
                        {ev.notes}
                      </p>
                    )}
                  </div>

                  {ev.mapsUrl && (
                    <a
                      href={ev.mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-2 w-full py-3 px-4 bg-[#8C6239] hover:bg-[#724E2C] text-white text-[11px] uppercase tracking-[0.2em] font-semibold transition-colors"
                    >
                      <span>Buka Peta Lokasi</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. CHAPTER III — KISAH PERJALANAN */}
      {content.love_stories && content.love_stories.length > 0 && (
        <section className="py-24 px-6 sm:px-10 max-w-5xl mx-auto border-b border-[#E5DDD0]">
          <div className="mb-14 pb-4 border-b border-[#E5DDD0]">
            <span className="text-[10px] uppercase tracking-[0.3em] text-[#8C6239] font-semibold block mb-1">
              Chapter III
            </span>
            <h2 className="text-3xl sm:text-4xl font-bodoni text-[#1A1714]">
              Kisah Perjalanan Kami
            </h2>
          </div>

          <div className="divide-y divide-[#E5DDD0]">
            {content.love_stories.map((item) => (
              <div key={item.id} className="py-8 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline">
                <div className="md:col-span-3">
                  <span className="text-2xl font-bodoni italic text-[#8C6239]">{item.year}</span>
                </div>
                <div className="md:col-span-9 space-y-2">
                  <h3 className="text-xl font-bodoni font-bold text-[#1A1714]">{item.title}</h3>
                  <p className="text-sm text-[#4A4239] leading-relaxed">{item.story}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. CHAPTER IV — GALERI */}
      {invitation.gallery && invitation.gallery.length > 0 && (
        <section className="py-24 px-6 sm:px-10 bg-[#FAF7F2] border-b border-[#E5DDD0]">
          <div className="max-w-5xl mx-auto">
            <div className="mb-14 pb-4 border-b border-[#E5DDD0]">
              <span className="text-[10px] uppercase tracking-[0.3em] text-[#8C6239] font-semibold block mb-1">
                Chapter IV
              </span>
              <h2 className="text-3xl sm:text-4xl font-bodoni text-[#1A1714]">
                Potret Momen Bahagia
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {invitation.gallery.map((photo) => (
                <button
                  type="button"
                  key={photo.id}
                  onClick={() => setActivePhoto(photo.image_url)}
                  className="group text-left bg-[#FFFFFF] p-2.5 border border-[#E5DDD0] cursor-pointer"
                >
                  <div className="aspect-[4/5] overflow-hidden bg-[#FAF7F2]">
                    <img
                      src={photo.image_url}
                      alt={photo.caption || 'Wedding portrait'}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  {photo.caption && (
                    <p className="text-xs text-[#6B5F52] mt-2.5 px-1">{photo.caption}</p>
                  )}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. GIFT, RSVP & WISHES */}
      <section className="py-24 px-6 sm:px-10 max-w-4xl mx-auto space-y-24">
        <GiftSection bankAccounts={content.bank_accounts} themeStyle="editorial" />
        <RsvpSection
          invitationId={invitation.id}
          initialGuestName={guestName}
          themeStyle="editorial"
        />
        <WishesSection
          invitationId={invitation.id}
          wishes={invitation.wishes}
          initialSenderName={guestName}
          themeStyle="editorial"
        />
      </section>

      {/* 7. FOOTER */}
      <footer className="py-12 px-6 bg-[#FAF7F2] border-t border-[#E5DDD0] text-center space-y-2">
        <p className="font-bodoni text-2xl text-[#1A1714]">
          {content.groom_nickname} &amp; {content.bride_nickname}
        </p>
        <p className="text-[11px] uppercase tracking-[0.25em] text-[#8C6239]">
          MAVENA Digital Atelier
        </p>
      </footer>

      {/* Lightbox */}
      {activePhoto && (
        <div
          onClick={() => setActivePhoto(null)}
          className="fixed inset-0 z-50 bg-[#FAF7F2]/95 backdrop-blur-md flex items-center justify-center p-6 cursor-pointer"
        >
          <img
            src={activePhoto}
            alt="Preview"
            className="max-h-[85vh] max-w-full object-contain border border-[#DFD5C7] bg-white p-2 shadow-xl"
          />
        </div>
      )}
    </article>
  );
}
