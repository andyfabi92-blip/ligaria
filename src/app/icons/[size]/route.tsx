import { ImageResponse } from 'next/og';

// Íconos PNG del manifest generados en build: no hace falta subir imágenes binarias.
export const dynamic = 'force-static';

export function generateStaticParams() {
  return [{ size: '180' }, { size: '192' }, { size: '512' }];
}

export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const px = size === '512' ? 512 : size === '180' ? 180 : 192; // 180 = apple-touch-icon de iOS

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundImage: 'radial-gradient(circle at 30% 20%, #BCC8FF 0%, #4B39FF 70%)',
          color: '#ffffff',
          fontSize: px * 0.5,
          fontWeight: 800
        }}
      >
        L
      </div>
    ),
    { width: px, height: px }
  );
}
