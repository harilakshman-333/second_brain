'use client'

import { useEffect, useRef, useState } from 'react'
import * as d3 from 'd3'
import type { GraphData, GraphNode } from '@/types'
import { MODULE_COLORS } from '@/lib/utils'

export default function GraphPage() {
  const svgRef = useRef<SVGSVGElement>(null)
  const [data, setData] = useState<GraphData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/graph').then(r => r.json()).then(d => { setData(d); setLoading(false) }).catch(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!data || !svgRef.current || data.nodes.length === 0) return

    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()

    const width = svgRef.current.clientWidth
    const height = svgRef.current.clientHeight

    const g = svg.append('g')

    // Zoom
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => g.attr('transform', event.transform))
    svg.call(zoom)

    const simulation = d3.forceSimulation(data.nodes as d3.SimulationNodeDatum[])
      .force('link', d3.forceLink(data.edges).id((d: any) => d.id).distance(100).strength(0.3))
      .force('charge', d3.forceManyBody().strength(-150))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(30))

    // Links
    const link = g.append('g')
      .selectAll('line')
      .data(data.edges)
      .enter().append('line')
      .attr('stroke', 'var(--border)')
      .attr('stroke-width', (d) => Math.max(0.5, d.strength * 2))
      .attr('stroke-opacity', 0.4)

    // Nodes
    const node = g.append('g')
      .selectAll('circle')
      .data(data.nodes)
      .enter().append('circle')
      .attr('r', 8)
      .attr('fill', (d) => MODULE_COLORS[d.type] || '#6366f1')
      .attr('stroke', 'var(--bg-primary)')
      .attr('stroke-width', 2)
      .style('cursor', 'pointer')

    // Labels
    const label = g.append('g')
      .selectAll('text')
      .data(data.nodes)
      .enter().append('text')
      .text((d) => d.title.length > 20 ? d.title.slice(0, 20) + '…' : d.title)
      .attr('font-size', 10)
      .attr('fill', 'var(--text-secondary)')
      .attr('dx', 14)
      .attr('dy', 4)

    // Tooltip on hover
    node.append('title').text((d) => `[${d.type}] ${d.title}`)

    // Drag behavior
    const drag = d3.drag<SVGCircleElement, GraphNode>()
      .on('start', (event, d: any) => {
        if (!event.active) simulation.alphaTarget(0.3).restart()
        d.fx = d.x; d.fy = d.y
      })
      .on('drag', (event, d: any) => { d.fx = event.x; d.fy = event.y })
      .on('end', (event, d: any) => {
        if (!event.active) simulation.alphaTarget(0)
        d.fx = null; d.fy = null
      })

    node.call(drag as any)

    simulation.on('tick', () => {
      link
        .attr('x1', (d: any) => d.source.x)
        .attr('y1', (d: any) => d.source.y)
        .attr('x2', (d: any) => d.target.x)
        .attr('y2', (d: any) => d.target.y)

      node.attr('cx', (d: any) => d.x).attr('cy', (d: any) => d.y)
      label.attr('x', (d: any) => d.x).attr('y', (d: any) => d.y)
    })

    return () => { simulation.stop() }
  }, [data])

  if (loading) {
    return <div className="fade-in"><div className="skeleton" style={{ height: 'calc(100vh - 120px)', borderRadius: '12px' }} /></div>
  }

  if (!data || data.nodes.length === 0) {
    return (
      <div className="fade-in">
        <div className="page-header"><h1 style={{ fontSize: '22px', fontWeight: 700 }}>🕸️ Knowledge Graph</h1></div>
        <div className="empty-state">
          <div className="empty-icon">🕸️</div>
          <h3>No connections yet</h3>
          <p>Start adding items to different modules. Shared tags will create connections automatically.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 style={{ fontSize: '22px', fontWeight: 700 }}>🕸️ Knowledge Graph</h1>
        <div style={{ display: 'flex', gap: '12px', fontSize: '11px' }}>
          {Object.entries(MODULE_COLORS).map(([mod, color]) => (
            <div key={mod} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: color }} />
              <span style={{ color: 'var(--text-muted)', textTransform: 'capitalize' }}>{mod}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="graph-container">
        <svg ref={svgRef} width="100%" height="100%" />
      </div>
    </div>
  )
}
