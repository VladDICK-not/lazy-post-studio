'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  ChevronLeft,
  ChevronRight,
  Check,
} from 'lucide-react';

interface DateTimePickerProps {
  value: string;
  onChange: (val: string) => void;
  onQuickPreset: (minutes: number, hour?: number) => void;
}

const MONTHS_RU = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
];

const DAYS_RU = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

export function DateTimePicker({ value, onChange, onQuickPreset }: DateTimePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedDate = value ? new Date(value) : new Date();
  const validDate = isNaN(selectedDate.getTime()) ? new Date() : selectedDate;

  const [viewYear, setViewYear] = useState(validDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(validDate.getMonth());

  const [hours, setHours] = useState(
    validDate.getHours().toString().padStart(2, '0')
  );
  const [minutes, setMinutes] = useState(
    validDate.getMinutes().toString().padStart(2, '0')
  );

  useEffect(() => {
    const d = value ? new Date(value) : new Date();
    const vDate = isNaN(d.getTime()) ? new Date() : d;
    setViewYear(vDate.getFullYear());
    setViewMonth(vDate.getMonth());
    setHours(vDate.getHours().toString().padStart(2, '0'));
    setMinutes(vDate.getMinutes().toString().padStart(2, '0'));
  }, [value]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const prevMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(viewYear - 1);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const nextMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(viewYear + 1);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfWeek = (year: number, month: number) => {
    const day = new Date(year, month, 1).getDay();
    return day === 0 ? 6 : day - 1;
  };

  const daysInCurrentMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDay = getFirstDayOfWeek(viewYear, viewMonth);

  const handleSelectDay = (day: number) => {
    const h = parseInt(hours, 10) || 0;
    const m = parseInt(minutes, 10) || 0;
    const newDate = new Date(viewYear, viewMonth, day, h, m, 0, 0);
    onChange(newDate.toISOString());
  };

  const handleTimeChange = (newHours: string, newMins: string) => {
    setHours(newHours);
    setMinutes(newMins);
    const h = parseInt(newHours, 10) || 0;
    const m = parseInt(newMins, 10) || 0;
    const day = validDate.getDate();
    const newDate = new Date(viewYear, viewMonth, day, h, m, 0, 0);
    onChange(newDate.toISOString());
  };

  const formatDisplay = () => {
    try {
      const d = value ? new Date(value) : new Date();
      const valid = isNaN(d.getTime()) ? new Date() : d;
      const day = valid.getDate();
      const monthName = MONTHS_RU[valid.getMonth()].toLowerCase();
      const year = valid.getFullYear();
      const h = valid.getHours().toString().padStart(2, '0');
      const m = valid.getMinutes().toString().padStart(2, '0');
      return `${day} ${monthName} ${year}, ${h}:${m}`;
    } catch {
      return value;
    }
  };

  const today = new Date();
  const isToday = (day: number) =>
    today.getDate() === day &&
    today.getMonth() === viewMonth &&
    today.getFullYear() === viewYear;

  const isSelected = (day: number) =>
    validDate.getDate() === day &&
    validDate.getMonth() === viewMonth &&
    validDate.getFullYear() === viewYear;

  return (
    <div className="relative" ref={containerRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-[#fafafa] hover:bg-[#f4f4f5] dark:bg-[#141415] dark:hover:bg-[#232325] border border-black/[0.08] dark:border-white/[0.08] text-[#171717] dark:text-[#ededed] transition-colors duration-150 text-left cursor-pointer focus:outline-none focus:border-[#0284c7] dark:focus:border-[#0ea5e9]"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-[8px] bg-[#f4f4f5] dark:bg-[#232325] border border-black/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6] flex items-center justify-center shrink-0">
            <CalendarIcon className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-xs text-[#737373] dark:text-[#85858b]">
              Запланировано на
            </p>
            <p className="text-sm font-medium text-[#171717] dark:text-[#ededed] font-mono tabular-nums">
              {formatDisplay()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#737373] dark:text-[#85858b]">
          <span className="hidden sm:inline">Изменить</span>
          <Clock className="w-4 h-4" strokeWidth={1.5} />
        </div>
      </button>

      {/* Quick Presets */}
      <div className="flex flex-wrap gap-2 mt-2">
        {[
          { label: '+30 мин', minutes: 30 },
          { label: '+1 час', minutes: 60 },
          { label: '+3 часа', minutes: 180 },
          { label: 'Завтра в 10:00', minutes: 0, hour: 10 },
        ].map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => onQuickPreset(preset.minutes, preset.hour)}
            className="h-8 text-xs px-3 rounded-[8px] bg-[#fafafa] hover:bg-[#f4f4f5] dark:bg-[#141415] dark:hover:bg-[#232325] border border-black/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150 font-medium cursor-pointer"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Floating Interactive Popover */}
      {isOpen && (
        <div className="absolute bottom-full left-0 mb-2 z-50 w-full sm:w-80 rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-4 shadow-[0_8px_24px_rgba(0,0,0,0.08)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.4)]">
          {/* Month Header Navigation */}
          <div className="flex items-center justify-between mb-3 px-1">
            <span className="text-sm font-medium text-[#171717] dark:text-[#ededed]">
              {MONTHS_RU[viewMonth]} {viewYear}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={prevMonth}
                className="w-7 h-7 flex items-center justify-center rounded-[6px] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150 cursor-pointer"
                title="Предыдущий месяц"
                aria-label="Предыдущий месяц"
              >
                <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={nextMonth}
                className="w-7 h-7 flex items-center justify-center rounded-[6px] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed] transition-colors duration-150 cursor-pointer"
                title="Следующий месяц"
                aria-label="Следующий месяц"
              >
                <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {/* Days of Week */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {DAYS_RU.map((day) => (
              <span
                key={day}
                className="text-xs font-medium text-[#737373] dark:text-[#85858b] py-1"
              >
                {day}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1 text-center mb-4">
            {Array.from({ length: firstDay }).map((_, i) => (
              <div key={`blank-${i}`} className="h-8" />
            ))}

            {Array.from({ length: daysInCurrentMonth }).map((_, i) => {
              const day = i + 1;
              const selected = isSelected(day);
              const isCurrentDay = isToday(day);

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={`h-8 rounded-[6px] text-xs font-mono tabular-nums font-medium transition-colors duration-150 relative flex items-center justify-center cursor-pointer ${
                    selected
                      ? 'bg-[#0284c7] dark:bg-[#0ea5e9] text-white'
                      : isCurrentDay
                      ? 'bg-[#f4f4f5] dark:bg-[#232325] text-[#0284c7] dark:text-[#0ea5e9]'
                      : 'hover:bg-[#f4f4f5] dark:hover:bg-[#232325] text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed]'
                  }`}
                >
                  {day}
                  {isCurrentDay && !selected && (
                    <span className="w-1 h-1 rounded-full bg-[#0284c7] dark:bg-[#0ea5e9] absolute bottom-1" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Time Picker Controls */}
          <div className="pt-3 border-t border-black/[0.08] dark:border-white/[0.08]">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6] flex items-center gap-2">
                <Clock className="w-4 h-4" strokeWidth={1.5} />
                Время
              </span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min="0"
                  max="23"
                  value={hours}
                  onChange={(e) => {
                    const val = e.target.value.padStart(2, '0').slice(-2);
                    handleTimeChange(val, minutes);
                  }}
                  className="w-12 h-8 text-center rounded-[6px] bg-[#fafafa] dark:bg-[#141415] border border-black/[0.08] dark:border-white/[0.08] font-mono tabular-nums text-xs font-medium text-[#171717] dark:text-[#ededed] focus:outline-none focus:border-[#0284c7] dark:focus:border-[#0ea5e9]"
                />
                <span className="font-mono text-[#737373] dark:text-[#85858b]">:</span>
                <input
                  type="number"
                  min="0"
                  max="59"
                  value={minutes}
                  onChange={(e) => {
                    const val = e.target.value.padStart(2, '0').slice(-2);
                    handleTimeChange(hours, val);
                  }}
                  className="w-12 h-8 text-center rounded-[6px] bg-[#fafafa] dark:bg-[#141415] border border-black/[0.08] dark:border-white/[0.08] font-mono tabular-nums text-xs font-medium text-[#171717] dark:text-[#ededed] focus:outline-none focus:border-[#0284c7] dark:focus:border-[#0ea5e9]"
                />
              </div>
            </div>

            {/* Quick Minute Chips */}
            <div className="grid grid-cols-4 gap-1 mb-3">
              {['00', '15', '30', '45'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleTimeChange(hours, m)}
                  className={`h-7 text-xs rounded-[6px] border font-mono tabular-nums transition-colors duration-150 cursor-pointer ${
                    minutes === m
                      ? 'bg-[#f4f4f5] dark:bg-[#232325] border-[#0284c7]/50 dark:border-[#0ea5e9]/50 text-[#171717] dark:text-[#ededed]'
                      : 'border-black/[0.08] dark:border-white/[0.08] text-[#737373] dark:text-[#85858b] hover:bg-[#f4f4f5] dark:hover:bg-[#232325]'
                  }`}
                >
                  :{m}
                </button>
              ))}
            </div>

            {/* Done Button */}
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-full h-9 flex items-center justify-center gap-2 px-3 rounded-[8px] bg-[#171717] hover:bg-[#2a2a2a] text-[#fafafa] dark:bg-[#ededed] dark:hover:bg-white dark:text-[#141415] text-xs font-medium active:scale-[0.98] transition-[background-color,transform] duration-150 cursor-pointer"
            >
              <Check className="w-4 h-4" strokeWidth={1.5} />
              <span>Применить дату</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
