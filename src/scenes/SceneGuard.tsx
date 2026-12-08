import { Component, createRef, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  fallback: ReactNode;
  onUnavailable?: (unavailable: boolean) => void;
};

export default class SceneGuard extends Component<Props> {
  state = { failed: false, lost: false };
  private container = createRef<HTMLDivElement>();

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onUnavailable?.(true);
  }

  private onLost = (event: Event) => {
    event.preventDefault();
    this.setState({ lost: true });
    this.props.onUnavailable?.(true);
  };

  private onRestored = () => {
    this.setState({ lost: false });
    this.props.onUnavailable?.(false);
  };

  componentDidMount() {
    this.container.current?.addEventListener("webglcontextlost", this.onLost, true);
    this.container.current?.addEventListener("webglcontextrestored", this.onRestored, true);
  }

  componentWillUnmount() {
    this.container.current?.removeEventListener("webglcontextlost", this.onLost, true);
    this.container.current?.removeEventListener("webglcontextrestored", this.onRestored, true);
  }

  render() {
    const { failed, lost } = this.state;
    return (
      <div className="scene-guard" ref={this.container}>
        {!failed && <div className="scene-canvas" style={lost ? { visibility: "hidden" } : undefined}>
          {this.props.children}
        </div>}
        {(failed || lost) && this.props.fallback}
      </div>
    );
  }
}
