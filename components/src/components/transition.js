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
      transitionType,
      direction,
      collapsedSize,
      duration,
      unmountOnExit,
      mountOnEnter,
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

    // Betty Blocks interactions only support a single primitive argument
    // (no objects), so type and duration can't travel together through one
    // function. Each type gets its own "In" interaction instead, taking an
    // optional numeric duration override; Out/Toggle stay type-agnostic and
    // just act on whichever type is currently active.
    const [override, setOverride] = useState({});
    const activeType = override.type !== undefined ? override.type : transitionType;
    const activeDuration =
      override.duration !== undefined ? override.duration : duration;
    const hasTransition = Boolean(activeType) && activeType !== 'none';

    const TransitionComponent = hasTransition
      ? transitionComponents[activeType] || Fade
      : null;

    const typeProps = {};
    if (activeType === 'slide') {
      typeProps.direction = direction;
    }
    if (activeType === 'collapse') {
      typeProps.collapsedSize = collapsedSize;
    }

    // A transition type is always played on render; leaving the type set to
    // "None" is the only way to skip the enter animation entirely.
    const hasConfiguredTransition = Boolean(transitionType) && transitionType !== 'none';
    const [visible, setVisible] = useState(
      hasConfiguredTransition ? false : initVisible,
    );
    const open = visible && logic;

    useEffect(() => {
      const enterAs = (type) => (durationOverride) => {
        setOverride((prev) => ({
          ...prev,
          type,
          ...(typeof durationOverride === 'number'
            ? { duration: durationOverride }
            : {}),
        }));
        setVisible(true);
      };

      /**
       * @name FadeIn
       * @param {Number} duration
       * @returns {Void}
       */
      B.defineFunction('FadeIn', enterAs('fade'));
      /**
       * @name GrowIn
       * @param {Number} duration
       * @returns {Void}
       */
      B.defineFunction('GrowIn', enterAs('grow'));
      /**
       * @name SlideIn
       * @param {Number} duration
       * @returns {Void}
       */
      B.defineFunction('SlideIn', enterAs('slide'));
      /**
       * @name ZoomIn
       * @param {Number} duration
       * @returns {Void}
       */
      B.defineFunction('ZoomIn', enterAs('zoom'));
      /**
       * @name CollapseIn
       * @param {Number} duration
       * @returns {Void}
       */
      B.defineFunction('CollapseIn', enterAs('collapse'));

      /**
       * @name TransitionOut
       * @param {Number} duration
       * @returns {Void}
       */
      B.defineFunction('TransitionOut', (durationOverride) => {
        if (typeof durationOverride === 'number') {
          setOverride((prev) => ({ ...prev, duration: durationOverride }));
        }
        setVisible(false);
      });
      /**
       * @name ToggleTransition
       * @param {Number} duration
       * @returns {Void}
       */
      B.defineFunction('ToggleTransition', (durationOverride) => {
        if (typeof durationOverride === 'number') {
          setOverride((prev) => ({ ...prev, duration: durationOverride }));
        }
        setVisible((prev) => !prev);
      });

      B.triggerEvent('OnRender');
      if (hasConfiguredTransition) {
        // A macrotask delay (rather than requestAnimationFrame) guarantees the
        // hidden state is actually painted before flipping to visible, even
        // when the initial render is produced by SSR/hydration.
        const timer = setTimeout(() => setVisible(true), 50);
        return () => clearTimeout(timer);
      }
      return undefined;
    }, []);

    const handleEntered = () => B.triggerEvent('OnEntered');
    const handleExited = () => B.triggerEvent('OnExited');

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

    return (
      <TransitionComponent
        in={open}
        timeout={activeDuration || undefined}
        unmountOnExit={unmountOnExit}
        mountOnEnter={mountOnEnter}
        onEntered={handleEntered}
        onExited={handleExited}
        {...typeProps}
      >
        {content}
      </TransitionComponent>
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
