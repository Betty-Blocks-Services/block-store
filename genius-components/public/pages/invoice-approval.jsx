<HolyGrailPageLayout
  headerSticky={true}
  header={
    <QuickActionNavbar
      logoUrl="https://www.bettyblocks.com/hubfs/logo-red-avatar.svg"
      logoAlt="Company Logo"
      userName="Sarah Johnson"
      userEmail="sarah.johnson@email.com"
      userAvatarUrl="https://i.pravatar.cc/150?u=sarah123"
      quickActionText="Save Address"
      menuItems={[
        { label: 'Dashboard', href: '/dashboard', isActive: false },
        { label: 'Orders', href: '/orders', isActive: false },
        { label: 'Account', href: '/account', isActive: true },
        { label: 'Support', href: '/support', isActive: false },
      ]}
      userMenuItems={[
        { label: 'Profile Settings', href: '/profile' },
        { label: 'Billing', href: '/billing' },
        { label: 'Notifications', href: '/notifications' },
        { label: 'Sign Out', href: '/logout' },
      ]}
    />
  }
  footer={
    <FourColumnNewsletterFooter
      logoUrl="https://www.bettyblocks.com/hubfs/logo-red-avatar.svg"
      logoAlt="Company Logo"
      newsletterTitle="Stay Updated"
      newsletterDescription="Get the latest updates on shipping options and delivery improvements."
      emailPlaceholder="Enter your email address"
      subscribeButtonText="Subscribe"
      copyrightText="© 2024 ShipFast Inc. All rights reserved."
      linkColumns={[
        {
          title: 'Account',
          links: [
            { text: 'Profile', url: '/profile' },
            { text: 'Orders', url: '/orders' },
            { text: 'Addresses', url: '/addresses' },
            { text: 'Payment Methods', url: '/payment' },
          ],
        },
        {
          title: 'Shipping',
          links: [
            { text: 'Shipping Rates', url: '/shipping-rates' },
            { text: 'Delivery Options', url: '/delivery' },
            { text: 'International', url: '/international' },
            { text: 'Track Package', url: '/tracking' },
          ],
        },
        {
          title: 'Support',
          links: [
            { text: 'Help Center', url: '/help' },
            { text: 'Contact Us', url: '/contact' },
            { text: 'Returns', url: '/returns' },
            { text: 'FAQ', url: '/faq' },
          ],
        },
        {
          title: 'Company',
          links: [
            { text: 'About Us', url: '/about' },
            { text: 'Careers', url: '/careers' },
            { text: 'Press', url: '/press' },
            { text: 'Privacy', url: '/privacy' },
          ],
        },
      ]}
      socialLinks={[
        {
          name: 'Facebook',
          url: 'https://facebook.com',
          iconPath:
            'M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z',
        },
        {
          name: 'Twitter',
          url: 'https://twitter.com',
          iconPath:
            'M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.072 4.072 0 012.8 9.713v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 012 18.407a11.616 11.616 0 006.29 1.84',
        },
      ]}
    />
  }
>
  <ResponsiveContainer maxWidth="64rem" paddingSm="1.5rem" paddingLg="2rem">
    <MetaActionsPageHeading
      title="Shipping Address"
      breadcrumbs={[
        { text: 'Account', href: '/account' },
        { text: 'Addresses', href: '/addresses' },
        { text: 'Add New Address', href: '/addresses/new' },
      ]}
      metadata={[
        {
          text: 'Required for checkout',
          iconPath: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
        },
        {
          text: 'Secure & encrypted',
          iconPath:
            'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z',
        },
      ]}
      actions={[
        {
          text: 'Save Address',
          variant: 'primary',
          iconPath: 'M5 13l4 4L19 7',
        },
        {
          text: 'Cancel',
          variant: 'secondary',
          iconPath: 'M6 18L18 6M6 6l12 12',
        },
      ]}
      mobileDropdown={{
        buttonText: 'Actions',
        items: [
          { text: 'Save Address', href: '#save' },
          { text: 'Cancel', href: '/addresses' },
        ],
      }}
    />

    <Division style={{ marginTop: '2rem' }}>
      <ThreeSectionCard
        header={
          <Division
            style={{ padding: '1.5rem', borderBottom: '1px solid #e5e7eb' }}
          >
            <Typography
              content="Address Information"
              variant="h3"
              weight="semibold"
              gutterBottom={true}
            />
            <Typography
              content="Please provide your complete shipping address. This information will be used for delivery and billing purposes."
              variant="p"
              color="#6b7280"
            />
          </Division>
        }
        footer={
          <Division
            style={{
              padding: '1.5rem',
              backgroundColor: '#f9fafb',
              borderTop: '1px solid #e5e7eb',
            }}
          >
            <Typography
              content="Address Verification"
              variant="h4"
              weight="medium"
              gutterBottom={true}
            />
            <Typography
              content="We'll verify your address to ensure accurate delivery. You may be contacted if any information needs clarification."
              variant="p"
              color="#6b7280"
            />
          </Division>
        }
      >
        <Division style={{ padding: '1.5rem', display: 'grid', gap: '1.5rem' }}>
          <Division
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '1rem',
            }}
          >
            <Division>
              <Typography
                content="First Name *"
                variant="label"
                weight="medium"
                gutterBottom={true}
              />
              <Typography
                content="Enter your first name"
                variant="p"
                color="#9ca3af"
              />
            </Division>
            <Division>
              <Typography
                content="Last Name *"
                variant="label"
                weight="medium"
                gutterBottom={true}
              />
              <Typography
                content="Enter your last name"
                variant="p"
                color="#9ca3af"
              />
            </Division>
          </Division>

          <Division>
            <Typography
              content="Company (Optional)"
              variant="label"
              weight="medium"
              gutterBottom={true}
            />
            <Typography
              content="Company or organization name"
              variant="p"
              color="#9ca3af"
            />
          </Division>

          <Division>
            <Typography
              content="Street Address *"
              variant="label"
              weight="medium"
              gutterBottom={true}
            />
            <Typography
              content="House number and street name"
              variant="p"
              color="#9ca3af"
            />
          </Division>

          <Division>
            <Typography
              content="Apartment, Suite, etc. (Optional)"
              variant="label"
              weight="medium"
              gutterBottom={true}
            />
            <Typography
              content="Apartment, suite, unit, building, floor, etc."
              variant="p"
              color="#9ca3af"
            />
          </Division>

          <Division
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: '1rem',
            }}
          >
            <Division>
              <Typography
                content="City *"
                variant="label"
                weight="medium"
                gutterBottom={true}
              />
              <Typography content="City name" variant="p" color="#9ca3af" />
            </Division>
            <Division>
              <Typography
                content="State/Province *"
                variant="label"
                weight="medium"
                gutterBottom={true}
              />
              <Typography
                content="State or province"
                variant="p"
                color="#9ca3af"
              />
            </Division>
            <Division>
              <Typography
                content="ZIP/Postal Code *"
                variant="label"
                weight="medium"
                gutterBottom={true}
              />
              <Typography
                content="ZIP or postal code"
                variant="p"
                color="#9ca3af"
              />
            </Division>
          </Division>

          <Division>
            <Typography
              content="Country *"
              variant="label"
              weight="medium"
              gutterBottom={true}
            />
            <Typography
              content="Select your country"
              variant="p"
              color="#9ca3af"
            />
          </Division>

          <Division>
            <Typography
              content="Phone Number (Optional)"
              variant="label"
              weight="medium"
              gutterBottom={true}
            />
            <Typography
              content="For delivery notifications and contact purposes"
              variant="p"
              color="#9ca3af"
            />
          </Division>
        </Division>
      </ThreeSectionCard>
    </Division>

    <Division style={{ marginTop: '2rem' }}>
      <SimpleCardStats
        title="Address Options"
        stats={[
          { label: 'Default Shipping', value: 'Set as primary' },
          { label: 'Billing Address', value: 'Same as shipping' },
          { label: 'Address Type', value: 'Residential' },
        ]}
      />
    </Division>

    <Division style={{ marginTop: '2rem' }}>
      <IconCardGrid
        title="Quick Address Templates"
        items={[
          {
            badgeText: 'HOME',
            badgeColor: '#10b981',
            title: 'Home Address',
            href: '#home-template',
            stats: 'Most common',
          },
          {
            badgeText: 'WORK',
            badgeColor: '#3b82f6',
            title: 'Work Address',
            href: '#work-template',
            stats: 'Business delivery',
          },
          {
            badgeText: 'GIFT',
            badgeColor: '#f59e0b',
            title: 'Gift Address',
            href: '#gift-template',
            stats: 'Send to others',
          },
        ]}
      />
    </Division>
  </ResponsiveContainer>
</HolyGrailPageLayout>;
