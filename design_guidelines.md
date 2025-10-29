# Brooks International Assessment Intelligence Platform - Design Guidelines

## Design Approach: Reference-Based Professional Enterprise

**Selected Approach**: Drawing inspiration from enterprise productivity platforms like Notion, Linear, and Asana, while maintaining the professional consulting industry standards similar to McKinsey Digital or Deloitte platforms.

**Justification**: This is a utility-focused enterprise application requiring efficiency, data clarity, and professional credibility for operational excellence consulting.

## Core Design Elements

### A. Color Palette

**Primary Brand Colors:**
- Primary Blue: 210 100% 20% (Brooks International #003366)
- Light Blue: 210 100% 95% (subtle backgrounds)
- Dark Mode Primary: 210 90% 25%

**Supporting Colors:**
- Text Primary: 210 15% 15% (light mode), 210 10% 90% (dark mode)
- Text Secondary: 210 10% 45% (light mode), 210 8% 65% (dark mode)
- Background: 0 0% 100% (light), 210 15% 8% (dark)
- Border: 210 15% 85% (light), 210 15% 20% (dark)
- Success: 140 65% 35% (for completed assessments)
- Warning: 35 85% 50% (for overdue tasks)
- Error: 0 70% 50% (for data validation issues)

### B. Typography

**Font Stack**: Inter (Google Fonts) for exceptional readability in data-heavy interfaces
- Headings: Inter 600-700 weight
- Body: Inter 400-500 weight
- Data/Metrics: Inter 500 weight (slightly heavier for emphasis)
- Captions: Inter 400 weight

**Hierarchy:**
- H1: 2xl (32px) - Page titles
- H2: xl (24px) - Section headers
- H3: lg (20px) - Subsection headers
- Body: base (16px) - Primary content
- Small: sm (14px) - Metadata, captions

### C. Layout System

**Spacing Primitives**: Use Tailwind units of 2, 4, 6, and 8 as primary spacing
- Micro spacing: p-2, gap-2 (8px)
- Standard spacing: p-4, m-4, gap-4 (16px)
- Section spacing: p-6, my-6 (24px)
- Major spacing: p-8, my-8 (32px)

**Grid System**: 12-column responsive grid with consistent gutters using gap-4

### D. Component Library

**Navigation**
- Clean sidebar navigation with collapsible sections
- Breadcrumb navigation for deep hierarchies
- Tab navigation for switching between engagement phases

**Data Display**
- Cards with subtle shadows and rounded corners (rounded-lg)
- Tables with alternating row colors and sticky headers
- Progress indicators with percentage completion
- Dashboard metrics cards with clear visual hierarchy

**Forms**
- Consistent form styling with proper spacing
- Real-time validation with inline error states
- Auto-save indicators with subtle animations
- Template-based interview forms with structured sections

**Interactive Elements**
- Primary buttons using brand blue with white text
- Secondary buttons with outline styling
- Data entry forms with clear visual feedback
- Modal dialogs for detailed data entry

### E. Enterprise-Specific Patterns

**Dashboard Layout**
- Executive summary cards at top
- Active engagements overview with progress bars
- Quick access to recent area sequences and client contacts
- Data quality indicators with visual status

**Assessment Interface**
- Multi-step forms with clear progress indication
- Side-by-side layout for template questions and responses
- Auto-calculation displays for OEE, Takt time, and efficiency metrics
- Export functionality prominently displayed

**Professional Aesthetics**
- Minimal use of animations - subtle hover states only
- Clean, data-focused design prioritizing information clarity
- Consistent spacing and alignment throughout
- Professional color treatment avoiding flashy elements

## Images

**No large hero images** - This is a utility-focused enterprise application. Use:
- Small avatar placeholders for client contacts (40x40px rounded-full)
- Company logos in header (max 120px width)
- Chart/graph visualizations using Recharts
- Document thumbnails for uploaded templates (60x80px)
- Status icons throughout the interface using Heroicons

**Visual Elements:**
- Subtle data visualization backgrounds
- Clean iconography for navigation and actions
- Professional chart styling with brand colors
- Minimal decorative elements maintaining enterprise credibility