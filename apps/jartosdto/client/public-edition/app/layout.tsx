import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
 title:'JartosDTo · Chat IA',description:'Chat de IA pública gratuita, contexto documental de texto e historial local.',
 metadataBase:new URL('https://msbross.me/app/jartosdto/'),
};
export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="es" className="dark"><body>{children}</body></html>;
}
