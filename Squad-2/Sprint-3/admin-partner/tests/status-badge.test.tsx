// @vitest-environment jsdom

import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatusBadge } from '../components/status/status-badge';

describe('StatusBadge', () => {
  it.each([
    ['pending', 'PENDING'],
    ['verified', 'VERIFIED'],
    ['rejected', 'REJECTED'],
  ] as const)('menampilkan status %s dengan benar', (status, label) => {
    render(<StatusBadge status={status} />);

    const badge = screen.getByText(label);

    expect(badge).toBeTruthy();
    expect(badge.classList.contains(status)).toBe(true);
  });
});
