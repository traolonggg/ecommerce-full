import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as { path?: string };
    const path = body.path || '/';
    revalidatePath(path, 'page');
    return NextResponse.json({ revalidated: true, path });
  } catch {
    return NextResponse.json({ revalidated: false }, { status: 400 });
  }
}
