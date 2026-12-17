<HolyGrailPageLayout
  header={
    <FlyoutMenuNavbar
      logoText="Dust - Lightweight React Alternative"
      logoSrc="https://www.bettyblocks.com/hubfs/logo-red-avatar.svg"
      dropdownTitle="Features"
      loginText="Get Started"
      navLinks={['Documentation', 'Examples', 'Community', 'Blog']}
      features={[
        {
          title: 'Minimal Bundle Size',
          description:
            'Only 3KB gzipped - perfect for performance-critical applications',
          iconPath: 'M13 10V3L4 14h7v7l9-11h-7z',
        },
        {
          title: 'React-Compatible API',
          description:
            'Drop-in replacement with familiar hooks and component patterns',
          iconPath:
            'M12 2l3.09 6.26L22 9l-5 4.87L18.18 22 12 18.27 5.82 22 7 13.87 2 9l6.91-.74L12 2z',
        },
        {
          title: 'TypeScript First',
          description:
            'Built with TypeScript for excellent developer experience and type safety',
          iconPath: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
        },
      ]}
      quickLinks={[
        {
          title: 'Quick Start Guide',
          iconPath: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
        },
        {
          title: 'Migration from React',
          iconPath:
            'M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2',
        },
      ]}
    />
  }
  footer={
    <FourColumnNewsletterFooter
      logoUrl="https://www.bettyblocks.com/hubfs/logo-red-avatar.svg"
      logoAlt="Dust Logo"
      newsletterTitle="Stay Updated"
      newsletterDescription="Get the latest updates on Dust releases, tutorials, and community highlights."
      emailPlaceholder="Enter your email"
      subscribeButtonText="Subscribe"
      copyrightText="© 2024 Dust. All rights reserved."
      linkColumns={[
        {
          title: 'Product',
          links: [
            { text: 'Documentation', url: '/docs' },
            { text: 'Examples', url: '/examples' },
            { text: 'Playground', url: '/playground' },
            { text: 'Changelog', url: '/changelog' },
          ],
        },
        {
          title: 'Community',
          links: [
            { text: 'GitHub', url: 'https://github.com/dust-js/dust' },
            { text: 'Discord', url: '/discord' },
            { text: 'Stack Overflow', url: '/stackoverflow' },
            { text: 'Reddit', url: '/reddit' },
          ],
        },
        {
          title: 'Resources',
          links: [
            { text: 'Blog', url: '/blog' },
            { text: 'Tutorials', url: '/tutorials' },
            { text: 'Best Practices', url: '/best-practices' },
            { text: 'Performance Guide', url: '/performance' },
          ],
        },
        {
          title: 'Support',
          links: [
            { text: 'Help Center', url: '/help' },
            { text: 'Contact Us', url: '/contact' },
            { text: 'Bug Reports', url: '/bugs' },
            { text: 'Feature Requests', url: '/features' },
          ],
        },
      ]}
      socialLinks={[
        {
          name: 'GitHub',
          url: 'https://github.com/dust-js/dust',
          iconPath:
            'M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z',
        },
        {
          name: 'Twitter',
          url: 'https://twitter.com/dustjs',
          iconPath:
            'M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.072 4.072 0 012.8 9.713v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 012 18.407a11.616 11.616 0 006.29 1.84',
        },
      ]}
    />
  }
>
  <ResponsiveContainer>
    <CenteredLandingHero
      announcementText="🎉 Dust v2.0 is now available with improved performance and new features"
      title="The Lightweight React Alternative You've Been Waiting For"
      description="Dust delivers the power of React with a fraction of the bundle size. Perfect for performance-critical applications, embedded widgets, and modern web development."
      primaryButtonText="Get Started"
      secondaryButtonText="View Documentation"
    />

    <Division style={{ marginTop: '4rem', marginBottom: '4rem' }}>
      <LeftAlignedLogoCloud
        heading="Trusted by developers at leading companies"
        logos={[
          {
            src: 'https://tailwindcss.com/plus-assets/img/logos/transistor-logo-gray-900.svg',
            alt: 'Transistor',
            width: 158,
            height: 48,
          },
          {
            src: 'https://tailwindcss.com/plus-assets/img/logos/reform-logo-gray-900.svg',
            alt: 'Reform',
            width: 158,
            height: 48,
          },
          {
            src: 'https://tailwindcss.com/plus-assets/img/logos/tuple-logo-gray-900.svg',
            alt: 'Tuple',
            width: 158,
            height: 48,
          },
          {
            src: 'https://tailwindcss.com/plus-assets/img/logos/savvycal-logo-gray-900.svg',
            alt: 'SavvyCal',
            width: 158,
            height: 48,
          },
          {
            src: 'https://tailwindcss.com/plus-assets/img/logos/statamic-logo-gray-900.svg',
            alt: 'Statamic',
            width: 158,
            height: 48,
          },
        ]}
      />
    </Division>

    <Division style={{ marginTop: '5rem', marginBottom: '5rem' }}>
      <Typography
        content="Why Choose Dust?"
        variant="h2"
        align="center"
        weight="bold"
        gutterBottom={true}
      />
      <Typography
        content="Built for modern web development with performance and developer experience in mind"
        variant="p"
        align="center"
        color="#6B7280"
        gutterBottom={true}
      />

      <ActionTileGridList
        actions={[
          {
            title: 'Tiny Bundle Size',
            description:
              "Only 3KB gzipped compared to React's 42KB. Perfect for performance-critical applications and embedded widgets.",
            href: '/docs/performance',
            iconPath: 'M13 10V3L4 14h7v7l9-11h-7z',
            iconBgColor: '#EF4444',
            iconColor: '#FFFFFF',
          },
          {
            title: 'Familiar API',
            description:
              'Use the same hooks, components, and patterns you already know from React. Migration is seamless.',
            href: '/docs/migration',
            iconPath:
              'M12 2l3.09 6.26L22 9l-5 4.87L18.18 22 12 18.27 5.82 22 7 13.87 2 9l6.91-.74L12 2z',
            iconBgColor: '#3B82F6',
            iconColor: '#FFFFFF',
          },
          {
            title: 'TypeScript Native',
            description:
              'Built from the ground up with TypeScript for excellent IntelliSense and type safety out of the box.',
            href: '/docs/typescript',
            iconPath: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
            iconBgColor: '#10B981',
            iconColor: '#FFFFFF',
          },
          {
            title: 'Modern Tooling',
            description:
              'Works seamlessly with Vite, Webpack, Rollup, and all modern build tools. No configuration needed.',
            href: '/docs/tooling',
            iconPath:
              'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z',
            iconBgColor: '#8B5CF6',
            iconColor: '#FFFFFF',
          },
          {
            title: 'Server-Side Rendering',
            description:
              'Full SSR support with Next.js, Nuxt, and other frameworks. Hydration is fast and efficient.',
            href: '/docs/ssr',
            iconPath:
              'M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01',
            iconBgColor: '#F59E0B',
            iconColor: '#FFFFFF',
          },
          {
            title: 'Active Community',
            description:
              'Join thousands of developers using Dust in production. Get help, share ideas, and contribute.',
            href: '/community',
            iconPath:
              'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z',
            iconBgColor: '#EC4899',
            iconColor: '#FFFFFF',
          },
        ]}
      />
    </Division>

    <Division style={{ marginTop: '5rem', marginBottom: '5rem' }}>
      <TrendingStats
        stats={[
          {
            label: 'Bundle Size',
            value: '3KB',
            trending: '94% smaller',
            trendingType: 'positive',
          },
          {
            label: 'GitHub Stars',
            value: '12.5K',
            trending: '+2.1K this month',
            trendingType: 'positive',
          },
          {
            label: 'NPM Downloads',
            value: '45K/week',
            trending: '+18% this week',
            trendingType: 'positive',
          },
          {
            label: 'Performance Score',
            value: '98/100',
            trending: 'Lighthouse',
            trendingType: 'positive',
          },
        ]}
      />
    </Division>

    <Division style={{ marginTop: '5rem', marginBottom: '5rem' }}>
      <TwoTierPricingSection
        subtitle="Pricing"
        title="Choose Your Plan"
        description="Dust is open source and free to use. Support the project with our commercial license for enterprise features."
        tiers={[
          {
            name: 'Open Source',
            price: '$0',
            frequency: 'forever',
            description:
              'Perfect for personal projects, startups, and open source applications.',
            features: [
              'Full Dust framework',
              'TypeScript support',
              'Community support',
              'MIT license',
              'All core features',
              'Documentation access',
            ],
            buttonText: 'Get Started',
            buttonLink: '/docs/installation',
          },
          {
            name: 'Commercial',
            price: '$99',
            frequency: 'per project',
            description:
              'For commercial applications that need additional features and priority support.',
            features: [
              'Everything in Open Source',
              'Priority email support',
              'Advanced debugging tools',
              'Performance profiler',
              'Commercial license',
              'Early access to features',
            ],
            buttonText: 'Purchase License',
            buttonLink: '/purchase',
          },
        ]}
      />
    </Division>
  </ResponsiveContainer>
</HolyGrailPageLayout>;
