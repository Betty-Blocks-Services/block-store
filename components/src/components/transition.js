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
      transitionInOnRender,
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
    const TransitionComponent = transitionComponents[transitionType] || Fade;

    const typeProps = {};
    if (transitionType === 'slide') {
      typeProps.direction = direction;
    }
    if (transitionType === 'collapse') {
      typeProps.collapsedSize = collapsedSize;
    }

    const [visible, setVisible] = useState(
      transitionInOnRender ? false : initVisible,
    );
    const open = visible && logic;

    useEffect(() => {
      B.defineFunction('TransitionIn', () => setVisible(true));
      B.defineFunction('TransitionOut', () => setVisible(false));
      B.defineFunction('ToggleTransition', () => setVisible((prev) => !prev));

      B.triggerEvent('OnRender');
      if (transitionInOnRender) {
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

    return (
      <TransitionComponent
        in={open}
        timeout={duration || undefined}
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
