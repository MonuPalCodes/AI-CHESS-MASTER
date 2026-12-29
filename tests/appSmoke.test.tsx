import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../src/App';

describe('AI Chess Master UI Smoke & Navigation Tests', () => {
  it('renders Dashboard with CONTINUE LEARNING button and navigates across sections', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/CONTINUE LEARNING/i)).toBeInTheDocument();
    });

    // Navigate to Learn Chess
    fireEvent.click(screen.getAllByText('Learn Chess')[0]);
    expect(await screen.findByText(/Complete Chess Learning Academy/i)).toBeInTheDocument();

    // Navigate to Chess Puzzles
    fireEvent.click(screen.getAllByText('Chess Puzzles')[0]);
    expect(await screen.findByText(/Chess Puzzle Arena/i)).toBeInTheDocument();

    // Navigate to AI Chess Coach
    fireEvent.click(screen.getAllByText('AI Chess Coach')[0]);
    expect(await screen.findByText(/Your Personal AI Chess Coach/i)).toBeInTheDocument();

    // Navigate to Settings
    fireEvent.click(screen.getAllByText('Settings')[0]);
    expect(await screen.findByText(/Personal Data & Privacy/i)).toBeInTheDocument();
  });
});
