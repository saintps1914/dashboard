import { NextResponse } from 'next/server';
import { syncContacts } from '@/lib/tasksCache';

export async function POST() {
  try {
    const result = await syncContacts();
    
    if (result.error) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Synced ${result.count} contacts`,
      count: result.count,
    });
  } catch (error: any) {
    console.error('Sync contacts error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to sync contacts' },
      { status: 500 }
    );
  }
}

