import { Component, type ReactNode } from 'react';
import EarthFallback from './EarthFallback';

interface Props { children: ReactNode }
interface State { hasError: boolean }

export class EarthErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return <EarthFallback />;
    return this.props.children;
  }
}
