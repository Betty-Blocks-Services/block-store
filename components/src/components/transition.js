(() => ({
  name: 'Transition',
  type: 'CONTAINER_COMPONENT',
  allowedTypes: ['BODY_COMPONENT', 'CONTAINER_COMPONENT', 'CONTENT_COMPONENT'],
  orientation: 'HORIZONTAL',
  jsx: (() => {
    const { env, useText, useLogic } = B;
    const { Fade, Grow, Slide, Zoom, Collapse } = window.MaterialUI.Core;
    const {
      visible: initVisible,
      displayLogic,
      showTransitionType,
      showDirection,
      showCollapsedSize,
      showDuration,
      hideTransitionType,
      hideDirection,
      hideCollapsedSize,
      hideDuration,
      hiddenBehavior,
      reserveSpaceBeforeFirstShow,
      dataComponentAttribute,
    } = options;
    const isDev = env === 'dev';
    const isEmpty = isDev && children.length === 0;
    const logic = useLogic(displayLogic);

    const transitionComponents = {
      fade: Fade,
      grow: Grow,
      slide: Slide,
      zoom: Zoom,
      collapse: Collapse,
    };

    // Show and hide are configured (type + duration) independently, so e.g.
    // "fade in" / "slide out" is a single component. `phase` tracks whichever
    // of the two is currently in effect.
    const showPhase = {
      type: showTransitionType,
      duration: showDuration,
      direction: showDirection,
      collapsedSize: showCollapsedSize,
    };
    const hidePhase = {
      type: hideTransitionType,
      duration: hideDuration,
      direction: hideDirection,
      collapsedSize: hideCollapsedSize,
    };
    const isAnimated = (phase) => Boolean(phase.type) && phase.type !== 'none';

    // "Collapse space" keeps the element mounted but removes it from layout
    // (display: none) once fully hidden, rather than reserving its box
    // (reserve-space) or removing it from the DOM entirely (remove-from-dom,
    // via react-transition-group's own unmountOnExit).
    const isCollapseMode = hiddenBehavior === 'collapse-space';

    const [phase, setPhase] = useState(showPhase);
    const [visible, setVisible] = useState(
      initVisible && isAnimated(showPhase) ? false : initVisible,
    );
    const [collapsed, setCollapsed] = useState(isCollapseMode && !initVisible);
    const open = visible && logic;

    const TransitionComponent = isAnimated(phase)
      ? transitionComponents[phase.type] || Fade
      : null;

    const typeProps = {};
    if (phase.type === 'slide') {
      typeProps.direction = phase.direction;
    }
    if (phase.type === 'collapse') {
      typeProps.collapsedSize = phase.collapsedSize;
    }

    // Tracks the latest `visible` value for ShowHide, which is registered
    // once (empty-deps effect below) and would otherwise close over a stale
    // value.
    const visibleRef = useRef(visible);
    useEffect(() => {
      visibleRef.current = visible;
    }, [visible]);

    useEffect(() => {
      let mounted = true;
      let pendingId = 0;

      // Switching phase (type) needs to settle for a tick before flipping
      // visibility, otherwise the new type mounts already at its end state
      // and no animation plays.
      const runPhase = (nextPhase, nextVisible) => {
        setPhase(nextPhase);
        if (nextVisible) {
          // Back in layout right away so there's a box to animate into;
          // collapsing back out (if configured) happens after the hide
          // animation finishes, in handleExited below.
          setCollapsed(false);
        }
        if (!isAnimated(nextPhase)) {
          setVisible(nextVisible);
          return;
        }
        pendingId += 1;
        const id = pendingId;
        setTimeout(() => {
          if (mounted && id === pendingId) {
            setVisible(nextVisible);
          }
        }, 50);
      };

      B.defineFunction('Show', () => runPhase(showPhase, true));
      B.defineFunction('Hide', () => runPhase(hidePhase, false));
      B.defineFunction('Show/Hide', () => {
        const next = !visibleRef.current;
        runPhase(next ? showPhase : hidePhase, next);
      });

      B.triggerEvent('OnRender');
      // Only auto-play the entrance transition when the component is meant
      // to start visible; "Initial visibility" off means stay hidden.
      if (initVisible && isAnimated(showPhase)) {
        runPhase(showPhase, true);
      }

      return () => {
        mounted = false;
      };
    }, []);

    const handleEntered = () => B.triggerEvent('OnEntered');
    const handleExited = () => {
      if (isCollapseMode) {
        setCollapsed(true);
      }
      B.triggerEvent('OnExited');
    };

    const content = (
      <div
        className={includeStyling(classes.root)}
        data-component={useText(dataComponentAttribute) || 'Transition'}
      >
        {isEmpty ? (
          <div className={classes.placeholder}>Transition</div>
        ) : (
          children
        )}
      </div>
    );

    // Keep content visible while editing so it stays selectable/editable on the canvas
    if (isDev) {
      return content;
    }

    if (!TransitionComponent) {
      return open ? content : null;
    }

    const transitionElement = (
      <TransitionComponent
        in={open}
        timeout={phase.duration || undefined}
        unmountOnExit={hiddenBehavior === 'remove-from-dom'}
        mountOnEnter={!reserveSpaceBeforeFirstShow}
        onEntered={handleEntered}
        onExited={handleExited}
        {...typeProps}
      >
        {content}
      </TransitionComponent>
    );

    if (!isCollapseMode) {
      return transitionElement;
    }

    return (
      <div style={collapsed ? { display: 'none' } : undefined}>
        {transitionElement}
      </div>
    );
  })(),
  styles: () => () => ({
    root: {
      width: '100%',
      boxSizing: 'border-box',
    },
    placeholder: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '4rem',
      fontSize: '0.75rem',
      color: '#262A3A',
      textTransform: 'uppercase',
      border: '0.0625rem dashed #AFB5C8',
      backgroundColor: '#F0F1F5',
      boxSizing: 'border-box',
    },
  }),
}))();
