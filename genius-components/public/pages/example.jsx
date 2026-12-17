<HolyGrailPageLayout
  header={
    <QuickActionNavbar
      logoUrl="https://www.bettyblocks.com/hubfs/logo-red-avatar.svg"
      logoAlt="TaskFlow Logo"
      userName="Sarah Chen"
      userEmail="sarah.chen@taskflow.com"
      userAvatarUrl="https://i.pravatar.cc/150?u=sarah123"
      quickActionText="Create Task"
      menuItems={[
        { label: 'Dashboard', href: '/dashboard', isActive: true },
        { label: 'Projects', href: '/projects', isActive: false },
        { label: 'Team', href: '/team', isActive: false },
        { label: 'Reports', href: '/reports', isActive: false },
      ]}
      userMenuItems={[
        { label: 'Your Profile', href: '/profile' },
        { label: 'Settings', href: '/settings' },
        { label: 'Sign out', href: '/logout' },
      ]}
    />
  }
  leftSidebar={
    <QuickLinksSidebarMenu
      logoUrl="https://www.bettyblocks.com/hubfs/logo-red-avatar.svg"
      logoAlt="TaskFlow"
      quickLinksTitle="Quick Actions"
      profileHref="/profile"
      profileImageUrl="https://i.pravatar.cc/150?u=sarah123"
      profileName="Sarah Chen"
      menuItems={[
        {
          href: '/dashboard',
          label: 'Dashboard',
          iconPath:
            'M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586l-2 2V5H5v14h14v-1.586l2-2V19a1 1 0 01-1 1H4a1 1 0 01-1-1V4z',
          active: true,
        },
        {
          href: '/tasks',
          label: 'All Tasks',
          iconPath: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
          active: false,
          badge: '23',
        },
        {
          href: '/my-tasks',
          label: 'My Tasks',
          iconPath:
            'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
          active: false,
          badge: '8',
        },
        {
          href: '/projects',
          label: 'Projects',
          iconPath:
            'M19 11H5m14-7v12a2 2 0 01-2 2H7a2 2 0 01-2-2V4a2 2 0 012-2h10a2 2 0 012 2v7z',
          active: false,
        },
        {
          href: '/calendar',
          label: 'Calendar',
          iconPath:
            'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
          active: false,
        },
        {
          href: '/team',
          label: 'Team',
          iconPath:
            'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a4 4 0 11-8 0 4 4 0 018 0z',
          active: false,
        },
      ]}
      quickLinks={[
        { href: '/tasks/new', name: 'New Task', initial: 'NT' },
        { href: '/projects/new', name: 'New Project', initial: 'NP' },
        { href: '/reports/weekly', name: 'Weekly Report', initial: 'WR' },
      ]}
    />
  }
  leftWidth="16rem"
  leftFullHeight={true}
  footer={
    <SimpleSocialFooter
      copyrightText="© 2024 TaskFlow Inc. All rights reserved."
      socialLinks={[
        {
          href: 'https://twitter.com/taskflow',
          label: 'Twitter',
          viewBox: '0 0 24 24',
          path: 'M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.072 4.072 0 012.8 9.713v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 012 18.407a11.616 11.616 0 006.29 1.84',
        },
        {
          href: 'https://github.com/taskflow',
          label: 'GitHub',
          viewBox: '0 0 24 24',
          path: 'M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z',
        },
      ]}
    />
  }
>
  <ResponsiveContainer>
    <Division
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '2rem',
        padding: '2rem 0',
      }}
    >
      <HeaderStatsCard
        title="Dashboard Overview"
        userName="Sarah Chen"
        userEmail="sarah.chen@taskflow.com"
        avatarUrl="https://i.pravatar.cc/150?u=sarah123"
        welcomeText="Welcome back"
        userRole="Project Manager"
        actionText="View Profile"
        href="/profile"
        stats={[
          { value: '23', label: 'Active Tasks' },
          { value: '8', label: 'Assigned to Me' },
          { value: '15', label: 'Completed This Week' },
          { value: '92%', label: 'On-Time Completion' },
        ]}
      />

      <Division
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '1.5rem',
        }}
      >
        <SimpleCardStats
          title="Task Overview"
          stats={[
            { label: 'Total Tasks', value: '156' },
            { label: 'In Progress', value: '23' },
            { label: 'Completed', value: '98' },
            { label: 'Overdue', value: '3' },
          ]}
        />

        <SimpleCardStats
          title="Team Performance"
          stats={[
            { label: 'Team Members', value: '12' },
            { label: 'Active Projects', value: '7' },
            { label: 'Avg. Completion Time', value: '3.2 days' },
            { label: 'Team Efficiency', value: '94%' },
          ]}
        />
      </Division>

      <ActionTileGridList
        actions={[
          {
            title: 'Create New Task',
            description: 'Add a new task to your project workflow',
            href: '/tasks/new',
            iconPath: 'M12 6v6m0 0v6m0-6h6m-6 0H6',
            iconBgColor: 'bg-blue-500',
            iconColor: 'text-white',
          },
          {
            title: 'View All Projects',
            description: 'Manage and track all your active projects',
            href: '/projects',
            iconPath:
              'M19 11H5m14-7v12a2 2 0 01-2 2H7a2 2 0 01-2-2V4a2 2 0 012-2h10a2 2 0 012 2v7z',
            iconBgColor: 'bg-green-500',
            iconColor: 'text-white',
          },
          {
            title: 'Team Calendar',
            description: 'Check deadlines and team availability',
            href: '/calendar',
            iconPath:
              'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
            iconBgColor: 'bg-purple-500',
            iconColor: 'text-white',
          },
          {
            title: 'Generate Report',
            description: 'Create detailed progress and performance reports',
            href: '/reports/new',
            iconPath:
              'M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
            iconBgColor: 'bg-orange-500',
            iconColor: 'text-white',
          },
        ]}
      />

      <CardTableLayout
        title="Recent Tasks"
        description="Your most recently updated tasks and their current status"
        actionLabel="View All Tasks"
        columns={[
          { key: 'task', label: 'Task' },
          { key: 'project', label: 'Project' },
          { key: 'assignee', label: 'Assignee' },
          { key: 'status', label: 'Status' },
          { key: 'dueDate', label: 'Due Date' },
          { key: 'priority', label: 'Priority' },
        ]}
        rows={[
          {
            task: 'Implement user authentication',
            project: 'Web App Redesign',
            assignee: 'Alex Johnson',
            status: 'In Progress',
            dueDate: 'Dec 15, 2024',
            priority: 'High',
          },
          {
            task: 'Design landing page mockups',
            project: 'Marketing Site',
            assignee: 'Emma Davis',
            status: 'Review',
            dueDate: 'Dec 12, 2024',
            priority: 'Medium',
          },
          {
            task: 'Database optimization',
            project: 'Performance Upgrade',
            assignee: 'Michael Brown',
            status: 'Completed',
            dueDate: 'Dec 10, 2024',
            priority: 'High',
          },
          {
            task: 'Write API documentation',
            project: 'Developer Tools',
            assignee: 'Sarah Chen',
            status: 'In Progress',
            dueDate: 'Dec 18, 2024',
            priority: 'Medium',
          },
          {
            task: 'User testing session',
            project: 'Mobile App',
            assignee: 'David Wilson',
            status: 'Scheduled',
            dueDate: 'Dec 20, 2024',
            priority: 'Low',
          },
        ]}
      />

      <LinkableItemStackedList
        items={[
          {
            primaryText: 'Web App Redesign',
            primaryLink: '/projects/web-app-redesign',
            secondaryText: '8 tasks remaining',
            secondaryLink: '/projects/web-app-redesign/tasks',
            avatar: 'https://i.pravatar.cc/150?u=project1',
            stats: {
              title: '75% Complete',
              subtitle: 'Due in 5 days',
              status: 'On Track',
            },
          },
          {
            primaryText: 'Marketing Site Launch',
            primaryLink: '/projects/marketing-site',
            secondaryText: '3 tasks remaining',
            secondaryLink: '/projects/marketing-site/tasks',
            avatar: 'https://i.pravatar.cc/150?u=project2',
            stats: {
              title: '90% Complete',
              subtitle: 'Due in 2 days',
              status: 'At Risk',
            },
          },
          {
            primaryText: 'Mobile App Development',
            primaryLink: '/projects/mobile-app',
            secondaryText: '15 tasks remaining',
            secondaryLink: '/projects/mobile-app/tasks',
            avatar: 'https://i.pravatar.cc/150?u=project3',
            stats: {
              title: '45% Complete',
              subtitle: 'Due in 3 weeks',
              status: 'On Track',
            },
          },
        ]}
        showAvatars={true}
        showStats={true}
      />
    </Division>
  </ResponsiveContainer>
</HolyGrailPageLayout>;
