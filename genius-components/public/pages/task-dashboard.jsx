<HolyGrailPageLayout
  headerSticky={true}
  leftWidth="16rem"
  leftFullHeight={true}
  header={
    <QuickActionNavbar
      logoUrl="https://www.bettyblocks.com/hubfs/logo-red-avatar.svg"
      logoAlt="TaskFlow Logo"
      userName="Sarah Johnson"
      userEmail="sarah.johnson@company.com"
      userAvatarUrl="https://i.pravatar.cc/150?u=sarah123"
      quickActionText="New Task"
      menuItems={[
        { label: 'Dashboard', href: '/dashboard', isActive: true },
        { label: 'Projects', href: '/projects', isActive: false },
        { label: 'Team', href: '/team', isActive: false },
        { label: 'Reports', href: '/reports', isActive: false },
      ]}
      userMenuItems={[
        { label: 'Profile Settings', href: '/profile' },
        { label: 'Notifications', href: '/notifications' },
        { label: 'Sign Out', href: '/logout' },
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
      profileName="Sarah Johnson"
      menuItems={[
        {
          href: '/dashboard',
          label: 'Dashboard',
          iconPath:
            'M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z',
          active: true,
        },
        {
          href: '/tasks',
          label: 'My Tasks',
          iconPath: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
          active: false,
          badge: '12',
        },
        {
          href: '/projects',
          label: 'Projects',
          iconPath:
            'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10',
          active: false,
        },
        {
          href: '/team',
          label: 'Team',
          iconPath:
            'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a4 4 0 11-8 0 4 4 0 018 0z',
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
          href: '/reports',
          label: 'Reports',
          iconPath:
            'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
          active: false,
        },
      ]}
      quickLinks={[
        { href: '/tasks/new', name: 'Create Task', initial: 'CT' },
        { href: '/projects/new', name: 'New Project', initial: 'NP' },
        { href: '/team/invite', name: 'Invite Member', initial: 'IM' },
      ]}
    />
  }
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
        {
          href: 'https://linkedin.com/company/taskflow',
          label: 'LinkedIn',
          viewBox: '0 0 24 24',
          path: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
        },
      ]}
    />
  }
>
  <ResponsiveContainer>
    <Division style={{ marginBottom: '2rem' }}>
      <TrendingStats
        stats={[
          {
            label: 'Total Tasks',
            value: '247',
            trending: '+12%',
            trendingType: 'positive',
          },
          {
            label: 'Completed Today',
            value: '18',
            trending: '+5%',
            trendingType: 'positive',
          },
          {
            label: 'In Progress',
            value: '34',
            trending: '-3%',
            trendingType: 'negative',
          },
          {
            label: 'Overdue',
            value: '8',
            trending: '+2',
            trendingType: 'negative',
          },
        ]}
      />
    </Division>

    <Division style={{ marginBottom: '2rem' }}>
      <ActionTileGridList
        actions={[
          {
            title: 'Create New Task',
            description: 'Add a new task to your workflow',
            href: '/tasks/new',
            iconPath: 'M12 4v16m8-8H4',
            iconBgColor: 'bg-blue-500',
            iconColor: 'text-white',
          },
          {
            title: 'View All Projects',
            description: 'Manage your active projects',
            href: '/projects',
            iconPath:
              'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10',
            iconBgColor: 'bg-green-500',
            iconColor: 'text-white',
          },
          {
            title: 'Team Performance',
            description: 'Check team productivity metrics',
            href: '/reports/team',
            iconPath:
              'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
            iconBgColor: 'bg-purple-500',
            iconColor: 'text-white',
          },
          {
            title: 'Calendar View',
            description: 'See tasks in calendar format',
            href: '/calendar',
            iconPath:
              'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
            iconBgColor: 'bg-orange-500',
            iconColor: 'text-white',
          },
        ]}
      />
    </Division>

    <Division
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '2rem',
        marginBottom: '2rem',
      }}
    >
      <Division>
        <Typography
          content="Recent Tasks"
          variant="h3"
          weight="semibold"
          gutterBottom={true}
        />
        <ActionableItemsList
          items={[
            {
              avatar: 'https://i.pravatar.cc/150?u=task1',
              primaryText: 'Implement user authentication',
              primaryLink: '/tasks/auth-123',
              secondaryText: 'Frontend Development',
              secondaryLink: '/projects/frontend',
              stats: {
                title: 'High Priority',
                detail: 'Due tomorrow',
                status: 'In Progress',
              },
              actions: [
                { label: 'Edit', href: '/tasks/auth-123/edit' },
                { label: 'Complete', href: '/tasks/auth-123/complete' },
                { label: 'Assign', href: '/tasks/auth-123/assign' },
              ],
            },
            {
              avatar: 'https://i.pravatar.cc/150?u=task2',
              primaryText: 'Database optimization',
              primaryLink: '/tasks/db-456',
              secondaryText: 'Backend Development',
              secondaryLink: '/projects/backend',
              stats: {
                title: 'Medium Priority',
                detail: 'Due next week',
                status: 'To Do',
              },
              actions: [
                { label: 'Edit', href: '/tasks/db-456/edit' },
                { label: 'Start', href: '/tasks/db-456/start' },
                { label: 'Assign', href: '/tasks/db-456/assign' },
              ],
            },
            {
              avatar: 'https://i.pravatar.cc/150?u=task3',
              primaryText: 'API documentation update',
              primaryLink: '/tasks/docs-789',
              secondaryText: 'Documentation',
              secondaryLink: '/projects/docs',
              stats: {
                title: 'Low Priority',
                detail: 'Due in 2 weeks',
                status: 'Review',
              },
              actions: [
                { label: 'Edit', href: '/tasks/docs-789/edit' },
                { label: 'Approve', href: '/tasks/docs-789/approve' },
                { label: 'Comment', href: '/tasks/docs-789/comment' },
              ],
            },
          ]}
        />
      </Division>

      <Division>
        <Typography
          content="Activity Timeline"
          variant="h3"
          weight="semibold"
          gutterBottom={true}
        />
        <CommentedTimelineFeedList
          activities={[
            {
              type: 'completion',
              author: 'Mike Chen',
              content: "completed task 'User registration form'",
              datetime: '2024-01-15T10:30:00Z',
              time: '10:30 AM',
              avatar: 'https://i.pravatar.cc/150?u=mike',
            },
            {
              type: 'action',
              author: 'Sarah Johnson',
              content: "assigned 'Database optimization' to Alex Rodriguez",
              datetime: '2024-01-15T09:15:00Z',
              time: '9:15 AM',
              avatar: 'https://i.pravatar.cc/150?u=sarah123',
            },
            {
              type: 'comment',
              author: 'Alex Rodriguez',
              content:
                'Started working on the authentication module. Will have initial implementation ready by EOD.',
              datetime: '2024-01-15T08:45:00Z',
              time: '8:45 AM',
              avatar: 'https://i.pravatar.cc/150?u=alex',
            },
            {
              type: 'action',
              author: 'Emma Wilson',
              content: "created new task 'Mobile app testing'",
              datetime: '2024-01-14T16:20:00Z',
              time: '4:20 PM',
              avatar: 'https://i.pravatar.cc/150?u=emma',
            },
          ]}
          currentUserAvatar="https://i.pravatar.cc/150?u=sarah123"
          commentPlaceholder="Add your update..."
          selectedMood={{
            label: 'Focused',
            color: 'blue',
            iconPath:
              'M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z',
          }}
          moodOptions={[
            {
              label: 'Focused',
              color: 'blue',
              iconPath:
                'M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z',
            },
            { label: 'Productive', color: 'green' },
            { label: 'Blocked', color: 'red' },
            { label: 'Learning', color: 'purple' },
          ]}
          submitButtonText="Post Update"
        />
      </Division>
    </Division>
  </ResponsiveContainer>
</HolyGrailPageLayout>;
