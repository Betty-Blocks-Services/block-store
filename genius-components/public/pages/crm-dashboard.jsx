<HolyGrailPageLayout
  header={
    <QuickActionNavbar
      logoUrl="https://www.bettyblocks.com/hubfs/logo-red-avatar.svg"
      logoAlt="CRM Logo"
      userName="Sarah Johnson"
      userEmail="sarah.johnson@company.com"
      userAvatarUrl="https://i.pravatar.cc/150?u=sarah123"
      quickActionText="Add Lead"
      menuItems={[
        { label: 'Dashboard', href: '/dashboard', isActive: true },
        { label: 'Leads', href: '/leads', isActive: false },
        { label: 'Customers', href: '/customers', isActive: false },
        { label: 'Opportunities', href: '/opportunities', isActive: false },
        { label: 'Reports', href: '/reports', isActive: false },
      ]}
      userMenuItems={[
        { label: 'Profile Settings', href: '/profile' },
        { label: 'Account Settings', href: '/account' },
        { label: 'Sign Out', href: '/logout' },
      ]}
    />
  }
  footer={
    <FourColumnNewsletterFooter
      logoUrl="https://www.bettyblocks.com/hubfs/logo-red-avatar.svg"
      logoAlt="CRM Platform"
      newsletterTitle="Stay Updated"
      newsletterDescription="Get the latest CRM tips and product updates delivered to your inbox."
      emailPlaceholder="Enter your email"
      subscribeButtonText="Subscribe"
      copyrightText="© 2024 CRM Platform. All rights reserved."
      linkColumns={[
        {
          title: 'Product',
          links: [
            { text: 'Features', url: '/features' },
            { text: 'Pricing', url: '/pricing' },
            { text: 'Integrations', url: '/integrations' },
          ],
        },
        {
          title: 'Support',
          links: [
            { text: 'Help Center', url: '/help' },
            { text: 'Contact Us', url: '/contact' },
            { text: 'Training', url: '/training' },
          ],
        },
        {
          title: 'Company',
          links: [
            { text: 'About', url: '/about' },
            { text: 'Careers', url: '/careers' },
            { text: 'Blog', url: '/blog' },
          ],
        },
        {
          title: 'Legal',
          links: [
            { text: 'Privacy', url: '/privacy' },
            { text: 'Terms', url: '/terms' },
            { text: 'Security', url: '/security' },
          ],
        },
      ]}
      socialLinks={[
        {
          name: 'Twitter',
          url: 'https://twitter.com',
          iconPath:
            'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z',
        },
        {
          name: 'LinkedIn',
          url: 'https://linkedin.com',
          iconPath:
            'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
        },
      ]}
    />
  }
>
  <ResponsiveContainer>
    <MetaActionsPageHeading
      title="CRM Dashboard"
      breadcrumbs={[
        { text: 'Home', href: '/' },
        { text: 'Dashboard', href: '/dashboard' },
      ]}
      metadata={[
        {
          text: 'Last updated: 2 minutes ago',
          iconPath: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
        },
        {
          text: 'Active leads: 47',
          iconPath:
            'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z',
        },
      ]}
      actions={[
        {
          text: 'Add Customer',
          variant: 'primary',
          iconPath: 'M12 6v6m0 0v6m0-6h6m-6 0H6',
        },
        {
          text: 'Import Data',
          variant: 'secondary',
          iconPath:
            'M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10',
        },
      ]}
      mobileDropdown={{
        buttonText: 'Actions',
        items: [
          { text: 'Add Customer', href: '/customers/new' },
          { text: 'Import Data', href: '/import' },
        ],
      }}
    />

    <TrendingStats
      stats={[
        {
          label: 'Total Customers',
          value: '2,847',
          trending: '+12%',
          trendingType: 'positive',
        },
        {
          label: 'Active Leads',
          value: '47',
          trending: '+8%',
          trendingType: 'positive',
        },
        {
          label: 'Conversion Rate',
          value: '24.3%',
          trending: '-2%',
          trendingType: 'negative',
        },
        {
          label: 'Monthly Revenue',
          value: '$89,420',
          trending: '+18%',
          trendingType: 'positive',
        },
      ]}
    />

    <Division
      style={{
        display: 'grid',
        gridTemplateColumns: '2fr 1fr',
        gap: '2rem',
        marginTop: '2rem',
      }}
    >
      <CardTableLayout
        title="Recent Leads"
        description="Track and manage your latest sales opportunities"
        actionLabel="View All Leads"
        columns={[
          { key: 'name', label: 'Lead Name' },
          { key: 'company', label: 'Company' },
          { key: 'status', label: 'Status' },
          { key: 'value', label: 'Est. Value' },
          { key: 'lastContact', label: 'Last Contact' },
        ]}
        rows={[
          {
            name: 'Michael Chen',
            company: 'TechCorp Inc',
            status: 'Qualified',
            value: '$15,000',
            lastContact: '2 hours ago',
          },
          {
            name: 'Sarah Williams',
            company: 'Design Studio',
            status: 'Contacted',
            value: '$8,500',
            lastContact: '1 day ago',
          },
          {
            name: 'David Rodriguez',
            company: 'Marketing Plus',
            status: 'Proposal Sent',
            value: '$22,000',
            lastContact: '3 days ago',
          },
          {
            name: 'Emily Johnson',
            company: 'StartupXYZ',
            status: 'Negotiation',
            value: '$35,000',
            lastContact: '5 hours ago',
          },
          {
            name: 'James Wilson',
            company: 'Enterprise Solutions',
            status: 'Qualified',
            value: '$45,000',
            lastContact: '1 day ago',
          },
        ]}
      />

      <Division>
        <Typography variant="h3" gutterBottom={true}>
          Quick Actions
        </Typography>
        <ActionTileGridList
          actions={[
            {
              title: 'Schedule Follow-up',
              description: 'Set reminders for customer meetings',
              href: '/schedule',
              iconPath:
                'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
              iconBgColor: 'bg-blue-500',
              iconColor: 'text-white',
            },
            {
              title: 'Create Proposal',
              description: 'Generate new sales proposals',
              href: '/proposals/new',
              iconPath:
                'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
              iconBgColor: 'bg-green-500',
              iconColor: 'text-white',
            },
            {
              title: 'Send Email',
              description: 'Reach out to prospects',
              href: '/email',
              iconPath:
                'M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
              iconBgColor: 'bg-purple-500',
              iconColor: 'text-white',
            },
            {
              title: 'View Reports',
              description: 'Analyze sales performance',
              href: '/reports',
              iconPath:
                'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
              iconBgColor: 'bg-orange-500',
              iconColor: 'text-white',
            },
          ]}
        />
      </Division>
    </Division>

    <Division style={{ marginTop: '3rem' }}>
      <Typography variant="h3" gutterBottom={true}>
        Upcoming Follow-ups
      </Typography>
      <LinkableItemStackedList
        items={[
          {
            primaryText: 'Call Michael Chen - TechCorp Inc',
            primaryLink: '/leads/michael-chen',
            secondaryText: 'Discuss pricing and implementation timeline',
            secondaryLink: '/leads/michael-chen/notes',
            avatar: 'https://i.pravatar.cc/150?u=michael123',
            stats: {
              title: 'Today 2:00 PM',
              subtitle: 'High Priority',
              status: 'scheduled',
            },
          },
          {
            primaryText: 'Demo for Sarah Williams - Design Studio',
            primaryLink: '/leads/sarah-williams',
            secondaryText: 'Product demonstration and Q&A session',
            secondaryLink: '/leads/sarah-williams/demo',
            avatar: 'https://i.pravatar.cc/150?u=sarah456',
            stats: {
              title: 'Tomorrow 10:00 AM',
              subtitle: 'Medium Priority',
              status: 'confirmed',
            },
          },
          {
            primaryText: 'Proposal Review - Enterprise Solutions',
            primaryLink: '/leads/james-wilson',
            secondaryText: 'Review contract terms with James Wilson',
            secondaryLink: '/leads/james-wilson/proposal',
            avatar: 'https://i.pravatar.cc/150?u=james789',
            stats: {
              title: 'Friday 3:30 PM',
              subtitle: 'High Priority',
              status: 'pending',
            },
          },
        ]}
        showAvatars={true}
        showStats={true}
      />
    </Division>
  </ResponsiveContainer>
</HolyGrailPageLayout>;
