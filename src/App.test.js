import { render, screen } from '@testing-library/react';
import App from './App';

// WebGL is checked in the browser; jsdom only renders the portfolio content.
jest.mock('./space/SpaceExplorer', () => ({
  PlanetSlot: () => null,
  SpaceExplorer: () => null,
}));

test('shows the current experience and a downloadable CV', () => {
  render(<App />);
  const government = screen.getByRole('heading', { name: 'Gobierno de San Juan' });
  const destored = screen.getByRole('heading', { name: 'Destored' });
  expect(government.compareDocumentPosition(destored) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(screen.getByText('Enero de 2026 - actualidad')).toBeInTheDocument();
  expect(screen.getByText('Agosto de 2023 - agosto de 2024')).toBeInTheDocument();
  expect(screen.queryByText(/Carmar/i)).not.toBeInTheDocument();
  const cv = screen.getByRole('link', { name: 'Mi CV' });
  expect(cv).toHaveAttribute('href', `${process.env.PUBLIC_URL}/CV_WalterGuevara.pdf`);
  expect(cv).toHaveAttribute('download', 'CV_WalterGuevara.pdf');
});
