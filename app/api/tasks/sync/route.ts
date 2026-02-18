import { NextResponse } from 'next/server';
import { syncTasks } from '@/lib/tasksCache';

export async function POST() {
  try {
    const result = await syncTasks();
    
    if (result.error) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Synced ${result.count} tasks`,
      count: result.count,
    });
  } catch (error: any) {
    console.error('Sync tasks error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to sync tasks' },
      { status: 500 }
    );
  }
}

