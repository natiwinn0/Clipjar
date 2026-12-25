import { Bricolage_Grotesque } from 'next/font/google';
import './globals.css';
const font = Bricolage_Grotesque({ subsets: ['latin'] });
export const metadata = { title: 'Clipjar', manifest: '/manifest.json' };
export const viewport = { themeColor: '#3b1c8c' };
export default function Layout({ children }) {
  return <html lang="en"><body className={font.className}>{children}</body></html>;
}
