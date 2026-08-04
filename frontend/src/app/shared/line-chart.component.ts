import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { TimeseriesPoint } from '../core/models/analytics.model';

const VIEW_WIDTH = 640;
const PAD_X = 8;
const PAD_TOP = 10;
const PAD_BOTTOM = 22;

interface Plotted {
  x: number;
  y: number;
  point: TimeseriesPoint;
}

/**
 * Inline SVG rather than a charting library: the dataset is a single series of
 * pre-bucketed points, so a dependency would cost more than it saves.
 */
@Component({
  selector: 'app-line-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (plotted().length === 0) {
      <p class="empty">No clicks in this period yet.</p>
    } @else {
      <svg
        class="chart"
        [attr.viewBox]="'0 0 ' + viewWidth + ' ' + height()"
        preserveAspectRatio="none"
        role="img"
        [attr.aria-label]="'Clicks over time, peak ' + maxValue() + ' per bucket'"
      >
        @for (line of gridLines(); track line.y) {
          <line
            [attr.x1]="padX"
            [attr.x2]="viewWidth - padX"
            [attr.y1]="line.y"
            [attr.y2]="line.y"
            class="chart__grid"
          />
        }

        <path [attr.d]="areaPath()" class="chart__area" />
        <polyline [attr.points]="linePoints()" class="chart__line" />

        @for (p of plotted(); track p.point.bucket) {
          <circle [attr.cx]="p.x" [attr.cy]="p.y" r="6" class="chart__hit">
            <title>{{ p.point.bucket }} — {{ p.point.clicks }} clicks</title>
          </circle>
        }
      </svg>

      <div class="chart__axis">
        <span>{{ firstLabel() }}</span>
        <span>{{ lastLabel() }}</span>
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .chart {
        width: 100%;
        height: 180px;
        overflow: visible;
      }

      .chart__grid {
        stroke: var(--border);
        stroke-width: 1;
        vector-effect: non-scaling-stroke;
      }

      .chart__area {
        fill: var(--accent);
        opacity: 0.12;
      }

      .chart__line {
        fill: none;
        stroke: var(--accent);
        stroke-width: 2;
        stroke-linejoin: round;
        stroke-linecap: round;
        /* Keeps the stroke even despite the non-uniform viewBox scaling. */
        vector-effect: non-scaling-stroke;
      }

      .chart__hit {
        fill: transparent;
        cursor: pointer;
      }

      .chart__hit:hover {
        fill: var(--accent);
      }

      .chart__axis {
        display: flex;
        justify-content: space-between;
        font-size: 12px;
        color: var(--text-muted);
        margin-top: 4px;
      }
    `,
  ],
})
export class LineChartComponent {
  readonly points = input.required<TimeseriesPoint[]>();
  readonly height = input(180);

  protected readonly viewWidth = VIEW_WIDTH;
  protected readonly padX = PAD_X;

  protected readonly maxValue = computed(() => {
    const peak = Math.max(...this.points().map((p) => p.clicks), 0);
    // A flat-zero series still needs a non-zero scale to divide by.
    return peak === 0 ? 1 : peak;
  });

  protected readonly plotted = computed<Plotted[]>(() => {
    const points = this.points();

    if (points.length === 0) {
      return [];
    }

    const usableWidth = VIEW_WIDTH - PAD_X * 2;
    const usableHeight = this.height() - PAD_TOP - PAD_BOTTOM;
    const max = this.maxValue();
    const step = points.length === 1 ? 0 : usableWidth / (points.length - 1);

    return points.map((point, index) => ({
      x: PAD_X + (points.length === 1 ? usableWidth / 2 : index * step),
      y: PAD_TOP + usableHeight - (point.clicks / max) * usableHeight,
      point,
    }));
  });

  protected readonly linePoints = computed(() =>
    this.plotted()
      .map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`)
      .join(' '),
  );

  protected readonly areaPath = computed(() => {
    const plotted = this.plotted();

    if (plotted.length === 0) {
      return '';
    }

    const baseline = this.height() - PAD_BOTTOM;
    const segments = plotted
      .map((p) => `L ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
      .join(' ');

    return [
      `M ${plotted[0].x.toFixed(2)} ${baseline}`,
      segments,
      `L ${plotted[plotted.length - 1].x.toFixed(2)} ${baseline}`,
      'Z',
    ].join(' ');
  });

  protected readonly gridLines = computed(() => {
    const usableHeight = this.height() - PAD_TOP - PAD_BOTTOM;

    return [0, 0.5, 1].map((fraction) => ({
      y: PAD_TOP + usableHeight * fraction,
    }));
  });

  protected readonly firstLabel = computed(
    () => this.points()[0]?.bucket ?? '',
  );

  protected readonly lastLabel = computed(
    () => this.points()[this.points().length - 1]?.bucket ?? '',
  );
}
