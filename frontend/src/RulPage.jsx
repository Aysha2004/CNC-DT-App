import Chart from './Chart.jsx'
import { RunBar, Stat, Status } from './shared.jsx'

export default function RulPage({ sim }) {
  const { data, history } = sim
  const result = data?.result
  const rpm = data?.readings['Rotational speed']
  const wear = data?.readings['Tool wear']
  const life = rpm ? 240 * (1500 / rpm) ** 4 : null
  const series = (get) => history.map((d) => ({ x: d.step, y: get(d) }))

  return (
    <>
      <RunBar sim={sim} />
      <div className="stats">
        <Stat label="RUL at current speed" value={result?.rul_minutes ?? '–'} unit="min" />
        <Stat label="Life left at 1500 rpm" value={wear === undefined ? '–' : Math.max(0, 240 - wear)} unit="min" />
        <Stat label="Tool wear" value={wear ?? '–'} unit="min" />
        <Status label="Tool condition (wear)" level={result?.tool_condition} />
      </div>

      <div className="charts">
        <Chart title="Tool wear progression" unit="min" max={260} color="#66adae"
          points={series((d) => d.readings['Tool wear'])}
          lines={[{ label: 'Warning above 170', value: 170, color: '#ffcc4d' },
            { label: 'Critical above 210', value: 210, color: '#ff5d5d' }]} />
        <Chart title="RUL trend at the speed of each minute" unit="min" max={300} color="#ff7a1a"
          points={series((d) => d.result.rul_minutes)}
          lines={[{ label: 'Operating warning below 70', value: 70, color: '#ffcc4d' },
            { label: 'Operating critical below 30', value: 30, color: '#ff5d5d' }]} />
      </div>

      <div className="card block">
        <div className="label">Method</div>
        <p>RUL is a physics-based estimate from Taylor’s tool life equation. It is not a machine learning prediction.</p>
        <p className="formula">Tool life = 240 × (1500 / rpm)⁴ minutes, RUL = tool life − wear (never below 0)</p>
        {life && (
          <p className="formula">
            Now: 240 × (1500 / {rpm})⁴ = {life.toFixed(1)} min, minus {wear} min of wear gives {result.rul_minutes} min
          </p>
        )}
        <div className="label">Assumptions and limits</div>
        <ul>
          <li>240 min reference life at 1500 rpm: the end of the dataset’s 200–240 min tool-wear failure window.</li>
          <li>Taylor exponent n = 0.25 (so the power is 1/n = 4): a typical assumed value, not measured.</li>
          <li>Only speed changes the tool life here. Torque, feed, material and coolant are not included.</li>
          <li>All wear is treated as if it built up at the current speed, so the estimate moves when speed changes.</li>
          <li>The warning levels are demonstration values, and the readings are simulated.</li>
        </ul>
      </div>
    </>
  )
}
