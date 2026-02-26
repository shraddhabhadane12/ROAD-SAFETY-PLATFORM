# 🎨 UI Color Reference - Quick Guide

## Primary Gradient System

### Main Gradient
```css
background: linear-gradient(135deg, #4F46E5, #06B6D4, #22D3EE);
```
**Visual:** Indigo → Cyan → Light Cyan  
**Use:** Primary buttons, hero elements, key CTAs

### Hover Gradient
```css
background: linear-gradient(135deg, #4338CA, #0891B2, #06B6D4);
```
**Visual:** Darker indigo → Darker cyan → Cyan  
**Use:** Button hover states

---

## Color Palette

### Primary Colors
| Color | Hex | Usage |
|-------|-----|-------|
| Primary | `#4F46E5` | Main brand color, buttons, links |
| Primary Deep | `#1E3A8A` | Dark backgrounds, headers |
| Accent Purple | `#6366F1` | Secondary actions, highlights |
| Accent Cyan | `#06B6D4` | Info elements, links |
| Accent Cyan Light | `#22D3EE` | Hover states, light accents |

### Background Colors
| Color | Hex | Usage |
|-------|-----|-------|
| Light | `#F8FAFC` | Page background |
| Card | `#FFFFFF` | Card backgrounds |
| Elevated | `#F1F5F9` | Elevated sections |

### Text Colors
| Color | Hex | Usage |
|-------|-----|-------|
| Primary | `#0F172A` | Main text, headings |
| Secondary | `#64748B` | Secondary text, descriptions |
| Tertiary | `#94A3B8` | Placeholder text, disabled |

### Semantic Colors
| Color | Hex | Usage |
|-------|-----|-------|
| Success | `#10B981` | Success messages, positive states |
| Warning | `#F59E0B` | Warning messages, caution |
| Danger | `#EF4444` | Error messages, destructive actions |

---

## Tailwind Classes Quick Reference

### Backgrounds
```jsx
// Gradient backgrounds
className="bg-gradient-primary"
className="bg-gradient-primary-hover"

// Solid backgrounds
className="bg-primary-600"
className="bg-primary-deep"
className="bg-surface-light"
className="bg-surface-card"

// Radial glows
className="radial-glow-primary"
className="radial-glow-cyan"
```

### Text Colors
```jsx
// Solid text
className="text-text-primary"
className="text-text-secondary"
className="text-primary-600"

// Gradient text
className="text-gradient-primary"
className="text-gradient-purple"
className="text-gradient-cyan"
```

### Buttons
```jsx
// Primary button
<button className="btn-primary">Click Me</button>

// Secondary button
<button className="btn-secondary">Click Me</button>

// Danger button
<button className="btn-danger">Delete</button>

// With Tailwind utilities
<button className="bg-gradient-primary text-white px-6 py-3 rounded-xl hover:shadow-xl transition">
  Custom Button
</button>
```

### Cards
```jsx
// Modern card
<div className="card-modern p-6">
  Content
</div>

// Card with hover
<div className="card-modern p-6 hover-lift">
  Content
</div>

// Card with hover effect
<div className="card-hover bg-white rounded-[20px] p-6">
  Content
</div>
```

### Inputs
```jsx
// Modern input (light backgrounds)
<input className="input-modern w-full" />

// Dark input (dark backgrounds)
<input className="input-dark w-full" />

// With focus ring
<input className="input-modern focus-ring-modern w-full" />
```

### Badges
```jsx
<span className="badge-primary">New</span>
<span className="badge-success">Active</span>
<span className="badge-warning">Pending</span>
<span className="badge-danger">Error</span>
```

### Glass Effects
```jsx
<div className="glass-primary p-6 rounded-xl">
  Glass effect with primary tint
</div>

<div className="glass-cyan p-6 rounded-xl">
  Glass effect with cyan tint
</div>

<div className="glass-dark p-6 rounded-xl">
  Glass effect for dark backgrounds
</div>
```

### Animations
```jsx
// Fade in animations
<div className="animate-fade-in-up">Content</div>
<div className="animate-fade-in-down">Content</div>
<div className="animate-scale-in">Content</div>

// With delays
<div className="animate-fade-in-up delay-200">Content</div>
<div className="animate-fade-in-up delay-400">Content</div>

// Hover effects
<div className="hover-lift">Lifts on hover</div>
<div className="gradient-glow">Glows on hover</div>

// Pulse glows
<div className="animate-pulse-glow">Pulsing glow</div>
<div className="animate-pulse-glow-cyan">Cyan pulsing glow</div>
```

---

## Component Examples

### Hero Section
```jsx
<section className="relative min-h-screen bg-surface-light">
  <div className="absolute inset-0 radial-glow-primary" />
  
  <div className="relative max-w-7xl mx-auto px-6 py-20">
    <div className="grid lg:grid-cols-2 gap-12 items-center">
      <div className="animate-fade-in-up">
        <h1 className="text-5xl font-bold text-text-primary mb-6">
          Modern <span className="text-gradient-primary">Healthcare</span>
        </h1>
        <p className="text-xl text-text-secondary mb-8">
          Your trusted healthcare platform
        </p>
        <button className="btn-primary">Get Started</button>
      </div>
      
      <div className="animate-fade-in-up delay-200">
        <img src="/mockup.png" className="hover-lift" />
      </div>
    </div>
  </div>
</section>
```

### Feature Card
```jsx
<div className="card-modern p-6 hover-lift">
  <div className="w-12 h-12 rounded-xl bg-gradient-primary flex items-center justify-center mb-4">
    <Icon className="w-6 h-6 text-white" />
  </div>
  <h3 className="text-xl font-semibold text-text-primary mb-2">
    Feature Title
  </h3>
  <p className="text-text-secondary">
    Feature description goes here
  </p>
</div>
```

### Stats Card
```jsx
<div className="card-modern p-6">
  <div className="flex items-center justify-between mb-4">
    <h3 className="text-sm font-medium text-text-secondary">Total Users</h3>
    <span className="badge-success">+12%</span>
  </div>
  <p className="text-4xl font-bold text-gradient-primary mb-2">2,543</p>
  <p className="text-sm text-text-secondary">vs last month</p>
</div>
```

### Form
```jsx
<form className="space-y-6">
  <div>
    <label className="block text-sm font-medium text-text-primary mb-2">
      Email
    </label>
    <input
      type="email"
      className="input-modern w-full focus-ring-modern"
      placeholder="you@example.com"
    />
  </div>
  
  <div>
    <label className="block text-sm font-medium text-text-primary mb-2">
      Password
    </label>
    <input
      type="password"
      className="input-modern w-full focus-ring-modern"
      placeholder="••••••••"
    />
  </div>
  
  <button type="submit" className="btn-primary w-full">
    Sign In
  </button>
</form>
```

### Modal
```jsx
<div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center">
  <div className="glass-primary rounded-[20px] p-8 max-w-md w-full animate-scale-in">
    <h2 className="text-2xl font-bold text-text-primary mb-4">
      Modal Title
    </h2>
    <p className="text-text-secondary mb-6">
      Modal content goes here
    </p>
    <div className="flex gap-4">
      <button className="btn-secondary flex-1">Cancel</button>
      <button className="btn-primary flex-1">Confirm</button>
    </div>
  </div>
</div>
```

### Navbar
```jsx
<nav className="bg-white border-b border-gray-100 sticky top-0 z-50">
  <div className="max-w-7xl mx-auto px-6 py-4">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center">
          <Logo className="w-6 h-6 text-white" />
        </div>
        <span className="text-xl font-bold text-text-primary">ResQ</span>
      </div>
      
      <div className="flex items-center gap-6">
        <a href="#" className="text-text-secondary hover:text-primary-600 transition">
          Features
        </a>
        <a href="#" className="text-text-secondary hover:text-primary-600 transition">
          About
        </a>
        <button className="btn-primary">Get Started</button>
      </div>
    </div>
  </div>
</nav>
```

---

## Responsive Design

### Breakpoints
```jsx
// Mobile first approach
<div className="
  px-4 py-8           // Mobile
  sm:px-6 sm:py-12    // Tablet (640px+)
  lg:px-8 lg:py-16    // Desktop (1024px+)
  xl:px-12 xl:py-20   // Large (1280px+)
">
  Content
</div>

// Grid responsive
<div className="
  grid 
  grid-cols-1         // Mobile: 1 column
  sm:grid-cols-2      // Tablet: 2 columns
  lg:grid-cols-3      // Desktop: 3 columns
  gap-6
">
  Cards
</div>
```

---

## Best Practices

### ✅ DO
- Use the primary gradient for main CTAs
- Apply hover-lift to interactive cards
- Use text-gradient-primary for emphasis
- Add focus-ring-modern to inputs
- Use badge components for status
- Apply card-modern for consistent cards
- Use radial-glow for hero sections

### ❌ DON'T
- Mix too many gradient colors
- Overuse animations
- Forget hover states
- Use low contrast text
- Skip focus indicators
- Ignore responsive design
- Use inconsistent spacing

---

## Quick Copy-Paste

### Button
```jsx
<button className="btn-primary">Click Me</button>
```

### Card
```jsx
<div className="card-modern p-6 hover-lift">Content</div>
```

### Input
```jsx
<input className="input-modern w-full focus-ring-modern" />
```

### Badge
```jsx
<span className="badge-primary">New</span>
```

### Gradient Text
```jsx
<h1 className="text-gradient-primary">Heading</h1>
```

### Glass Card
```jsx
<div className="glass-primary p-6 rounded-xl">Content</div>
```

---

**Quick Reference Complete!** 🎨
