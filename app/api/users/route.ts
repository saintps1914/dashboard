import { NextRequest, NextResponse } from 'next/server';
import { getAllUsers, saveAllUsers, toPublicUser, WidgetToggles } from '@/lib/userStore';

export async function GET() {
  const users = await getAllUsers();
  return NextResponse.json({ users: users.map(toPublicUser) });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, widgets } = body as { id?: string; widgets?: WidgetToggles };

    if (!id || !widgets) {
      return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 });
    }

    const users = await getAllUsers();
    const index = users.findIndex((u) => u.id === id);

    if (index === -1) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    const user = users[index];

    // Do not allow disabling all widgets for admin to avoid lockout
    const newWidgets: WidgetToggles = {
      managerTasks: widgets.managerTasks,
      specialistTasks: widgets.specialistTasks,
      salesReport: widgets.salesReport,
    };

    if (user.role === 'admin') {
      if (!newWidgets.managerTasks && !newWidgets.specialistTasks && !newWidgets.salesReport) {
        return NextResponse.json({ success: false, error: 'Admin must have at least one widget enabled' }, { status: 400 });
      }
    }

    users[index] = {
      ...user,
      widgets: newWidgets,
    };

    await saveAllUsers(users);

    return NextResponse.json({ success: true, user: toPublicUser(users[index]) });
  } catch (error) {
    console.error('Update user error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
