<HolyGrailPageLayout
  headerSticky={true}
  leftSidebar={
    <QuickLinksSidebarMenu
      logoUrl="https://www.bettyblocks.com/hubfs/logo-red-avatar.svg"
      logoAlt="CRM Logo"
      quickLinksTitle="Quick Actions"
      profileHref="/profile"
      profileImageUrl="https://i.pravatar.cc/150?u=currentuser123"
      profileName="Sarah Johnson"
      menuItems={[
        {
          href: '/dashboard',
          label: 'Dashboard',
          iconPath:
            'M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586l-2 2V6H5v12h6.586l-2 2H4a1 1 0 01-1-1V4z',
          active: false,
        },
        {
          href: '/deals',
          label: 'Deals',
          iconPath:
            'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z',
          active: true,
          badge: '23',
        },
        {
          href: '/contacts',
          label: 'Contacts',
          iconPath:
            'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
          active: false,
          badge: '156',
        },
        {
          href: '/companies',
          label: 'Companies',
          iconPath:
            'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4',
          active: false,
        },
        {
          href: '/activities',
          label: 'Activities',
          iconPath:
            'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2',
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
        {
          href: '/deals/new',
          name: 'New Deal',
          initial: 'D',
        },
        {
          href: '/contacts/new',
          name: 'Add Contact',
          initial: 'C',
        },
        {
          href: '/companies/new',
          name: 'New Company',
          initial: 'Co',
        },
        {
          href: '/activities/call',
          name: 'Log Call',
          initial: 'L',
        },
      ]}
    />
  }
  leftWidth="16rem"
  leftFullHeight={true}
  header={
    <QuickActionNavbar
      logoUrl="https://www.bettyblocks.com/hubfs/logo-red-avatar.svg"
      logoAlt="CRM System"
      quickActionText="New Deal"
      userName="Sarah Johnson"
      userEmail="sarah.johnson@company.com"
      userAvatarUrl="https://i.pravatar.cc/150?u=currentuser123"
      menuItems={[
        {
          label: 'Pipeline',
          href: '/pipeline',
          isActive: false,
        },
        {
          label: 'Deals',
          href: '/deals',
          isActive: true,
        },
        {
          label: 'Contacts',
          href: '/contacts',
          isActive: false,
        },
        {
          label: 'Reports',
          href: '/reports',
          isActive: false,
        },
      ]}
      userMenuItems={[
        {
          label: 'Your Profile',
          href: '/profile',
        },
        {
          label: 'Settings',
          href: '/settings',
        },
        {
          label: 'Support',
          href: '/support',
        },
        {
          label: 'Sign out',
          href: '/logout',
        },
      ]}
    />
  }
  footer={
    <SimpleSocialFooter
      copyrightText="© 2024 CRM Pro. All rights reserved."
      socialLinks={[
        {
          href: 'https://twitter.com/crmprо',
          label: 'Twitter',
          viewBox: '0 0 24 24',
          path: 'M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.072 4.072 0 012.8 9.713v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 012 18.407a11.616 11.616 0 006.29 1.84',
        },
        {
          href: 'https://linkedin.com/company/crmpro',
          label: 'LinkedIn',
          viewBox: '0 0 24 24',
          path: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
        },
      ]}
    />
  }
>
  <ResponsiveContainer>
    <MetaActionsPageHeading
      title="Deals Overview"
      breadcrumbs={[
        {
          text: 'Dashboard',
          href: '/dashboard',
        },
        {
          text: 'Deals',
          href: '/deals',
        },
      ]}
      metadata={[
        {
          text: '23 Active Deals',
          iconPath:
            'M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z',
        },
        {
          text: '$2.4M Pipeline Value',
          iconPath:
            'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
        },
        {
          text: 'Last updated 2 hours ago',
          iconPath: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
        },
      ]}
      actions={[
        {
          text: 'Export',
          variant: 'secondary',
          iconPath:
            'M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
        },
        {
          text: 'New Deal',
          variant: 'primary',
          iconPath: 'M12 6v6m0 0v6m0-6h6m-6 0H6',
        },
      ]}
      mobileDropdown={{
        buttonText: 'Actions',
        items: [
          {
            text: 'Export Deals',
            href: '/deals/export',
          },
          {
            text: 'Import Deals',
            href: '/deals/import',
          },
          {
            text: 'Bulk Edit',
            href: '/deals/bulk-edit',
          },
        ],
      }}
    />

    <Division style={{ marginTop: '2rem', marginBottom: '2rem' }}>
      <TrendingStats
        stats={[
          {
            label: 'Total Pipeline Value',
            value: '$2,400,000',
            trending: '+12.5%',
            trendingType: 'positive',
          },
          {
            label: 'Deals Won This Month',
            value: '8',
            trending: '+25%',
            trendingType: 'positive',
          },
          {
            label: 'Average Deal Size',
            value: '$104,348',
            trending: '-3.2%',
            trendingType: 'negative',
          },
          {
            label: 'Win Rate',
            value: '34.8%',
            trending: '+5.1%',
            trendingType: 'positive',
          },
        ]}
      />
    </Division>

    <CardTableLayout
      title="Active Deals"
      description="Manage and track your sales opportunities through the pipeline"
      actionLabel="Add New Deal"
      columns={[
        { key: 'dealName', label: 'Deal Name' },
        { key: 'company', label: 'Company' },
        { key: 'contact', label: 'Contact' },
        { key: 'value', label: 'Value' },
        { key: 'stage', label: 'Stage' },
        { key: 'probability', label: 'Probability' },
        { key: 'closeDate', label: 'Expected Close' },
        { key: 'owner', label: 'Owner' },
      ]}
      rows={[
        {
          dealName: 'Enterprise Software License',
          company: 'TechCorp Solutions',
          contact: 'Michael Chen',
          value: '$450,000',
          stage: 'Proposal',
          probability: '75%',
          closeDate: '2024-02-15',
          owner: 'Sarah Johnson',
        },
        {
          dealName: 'Cloud Migration Project',
          company: 'Global Industries',
          contact: 'Emma Rodriguez',
          value: '$280,000',
          stage: 'Negotiation',
          probability: '85%',
          closeDate: '2024-01-30',
          owner: 'David Kim',
        },
        {
          dealName: 'Marketing Automation Platform',
          company: 'StartupXYZ',
          contact: 'Alex Thompson',
          value: '$125,000',
          stage: 'Demo',
          probability: '45%',
          closeDate: '2024-03-10',
          owner: 'Lisa Wang',
        },
        {
          dealName: 'Security Audit Services',
          company: 'Financial Corp',
          contact: 'Robert Davis',
          value: '$95,000',
          stage: 'Qualified',
          probability: '60%',
          closeDate: '2024-02-28',
          owner: 'Sarah Johnson',
        },
        {
          dealName: 'Data Analytics Solution',
          company: 'RetailChain Inc',
          contact: 'Jennifer Wilson',
          value: '$320,000',
          stage: 'Proposal',
          probability: '70%',
          closeDate: '2024-03-05',
          owner: 'Mark Stevens',
        },
        {
          dealName: 'Mobile App Development',
          company: 'HealthTech Startup',
          contact: 'Dr. Amanda Foster',
          value: '$180,000',
          stage: 'Discovery',
          probability: '30%',
          closeDate: '2024-04-15',
          owner: 'David Kim',
        },
        {
          dealName: 'ERP Implementation',
          company: 'Manufacturing Plus',
          contact: 'James Miller',
          value: '$750,000',
          stage: 'Negotiation',
          probability: '80%',
          closeDate: '2024-02-20',
          owner: 'Lisa Wang',
        },
        {
          dealName: 'Training & Consulting',
          company: 'Education Group',
          contact: 'Susan Taylor',
          value: '$65,000',
          stage: 'Proposal',
          probability: '55%',
          closeDate: '2024-03-01',
          owner: 'Mark Stevens',
        },
      ]}
    />
  </ResponsiveContainer>
</HolyGrailPageLayout>;
