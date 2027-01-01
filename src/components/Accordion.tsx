import React from 'react';
import { ChevronDown } from 'lucide-react';

interface AccordionProps {
  title: string;
  icon?: React.ReactNode;
  summary?: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

/** Seção em sanfona: abre de cima para baixo ao clicar no título. */
export const Accordion: React.FC<AccordionProps> = ({ title, icon, summary, open, onToggle, children }) => (
  <div className={`accordion ${open ? 'is-open' : ''}`}>
    <button type="button" className="accordion-head" aria-expanded={open} onClick={onToggle}>
      {icon}
      <strong>{title}</strong>
      {summary && <small>{summary}</small>}
      <ChevronDown className="accordion-chevron" size={18} />
    </button>
    <div className="accordion-wrap">
      <div className="accordion-inner">
        <div className="accordion-body">{children}</div>
      </div>
    </div>
  </div>
);
