'use client';

import React, { useRef, useState, useEffect } from 'react';

interface Tab {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: string;
}

interface TabBarProps {
  tabs: Tab[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  variant?: 'pill' | 'underline';
  size?: 'sm' | 'md';
  className?: string;
  fullWidth?: boolean;
}

export function TabBar({
  tabs,
  activeTab,
  onTabChange,
  variant = 'pill',
  size = 'md',
  className = '',
  fullWidth = false,
}: TabBarProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [indicatorStyle, setIndicatorStyle] = useState<React.CSSProperties>({});

  useEffect(() => {
    if (!containerRef.current) return;
    const activeButton = containerRef.current.querySelector(
      `[data-tab-id="${activeTab}"]`
    ) as HTMLElement;
    if (!activeButton) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const buttonRect = activeButton.getBoundingClientRect();

    setIndicatorStyle({
      width: buttonRect.width,
      transform: `translateX(${buttonRect.left - containerRect.left}px)`,
    });
  }, [activeTab, tabs]);

  if (variant === 'pill') {
    return (
      <div
        ref={containerRef}
        className={`
          relative flex rounded-full p-1
          bg-[#edf2ed] border border-[#dbe3dd]
          ${fullWidth ? 'w-full' : 'w-fit'}
          ${className}
        `}
      >
        <div
          className="absolute top-1 left-0 h-[calc(100%-8px)] rounded-full bg-white shadow-sm border border-[#dbe3dd] transition-all duration-300"
          style={{
            ...indicatorStyle,
            transitionTimingFunction: 'cubic-bezier(0.34, 1.35, 0.64, 1)',
          }}
        />

        {tabs.map((tab) => (
          <button
            key={tab.id}
            data-tab-id={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`
              relative z-10 flex items-center justify-center gap-1.5
              ${fullWidth ? 'flex-1' : ''}
              ${size === 'sm' ? 'px-3.5 py-1.5 text-[12px]' : 'px-4 py-2 text-[13px]'}
              rounded-full font-display font-semibold
              transition-colors duration-200 cursor-pointer
              ${
                activeTab === tab.id
                  ? 'text-[#17383a]'
                  : 'text-[#536b60] hover:text-[#17383a]'
              }
            `}
          >
            {tab.icon && <span className="shrink-0">{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.badge && (
              <span className="ml-1 px-1.5 py-0.5 text-[11px] rounded-full bg-[#17383a] text-[#f2eee4] font-bold">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative flex border-b border-[#dbe3dd] ${className}`}
    >
      <div
        className="absolute bottom-0 left-0 h-[2px] bg-[#17383a] rounded-full transition-all duration-300"
        style={{
          ...indicatorStyle,
          transitionTimingFunction: 'cubic-bezier(0.34, 1.35, 0.64, 1)',
        }}
      />

      {tabs.map((tab) => (
        <button
          key={tab.id}
          data-tab-id={tab.id}
          onClick={() => onTabChange(tab.id)}
          className={`
            flex items-center justify-center gap-1.5
            ${fullWidth ? 'flex-1' : ''}
            ${size === 'sm' ? 'px-3 py-2 text-[12px]' : 'px-4 py-2.5 text-[13px]'}
            font-display font-semibold
            transition-colors duration-200 cursor-pointer
            ${
              activeTab === tab.id
                ? 'text-[#17383a]'
                : 'text-[#536b60] hover:text-[#17383a]'
            }
          `}
        >
          {tab.icon && <span className="shrink-0">{tab.icon}</span>}
          <span>{tab.label}</span>
        </button>
      ))}
    </div>
  );
}

/* Deep Pine variant */
interface DarkTabBarProps {
  tabs: { id: string; label: string }[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  className?: string;
}

export function DarkTabBar({
  tabs,
  activeTab,
  onTabChange,
  className = '',
}: DarkTabBarProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [indicatorStyle, setIndicatorStyle] = useState<React.CSSProperties>({});

  useEffect(() => {
    if (!containerRef.current) return;
    const activeButton = containerRef.current.querySelector(
      `[data-tab-id="${activeTab}"]`
    ) as HTMLElement;
    if (!activeButton) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const buttonRect = activeButton.getBoundingClientRect();

    setIndicatorStyle({
      width: buttonRect.width,
      transform: `translateX(${buttonRect.left - containerRect.left}px)`,
    });
  }, [activeTab, tabs]);

  return (
    <div
      ref={containerRef}
      className={`relative flex rounded-full p-1 bg-white/[0.06] border border-white/15 ${className}`}
    >
      <div
        className="absolute top-1 left-0 h-[calc(100%-8px)] rounded-full bg-[#366f68] shadow-sm transition-all duration-300"
        style={{
          ...indicatorStyle,
          transitionTimingFunction: 'cubic-bezier(0.34, 1.35, 0.64, 1)',
        }}
      />
      {tabs.map((tab) => (
        <button
          key={tab.id}
          data-tab-id={tab.id}
          onClick={() => onTabChange(tab.id)}
          className={`
            relative z-10 flex-1 py-2 rounded-full text-[13px] font-display font-semibold
            transition-colors duration-200 cursor-pointer
            ${activeTab === tab.id ? 'text-[#f2eee4]' : 'text-[#b4ccc8] hover:text-white'}
          `}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
