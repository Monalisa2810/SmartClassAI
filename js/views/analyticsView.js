// js/views/analyticsView.js
import Chart from 'chart.js/auto';
import { setupChartDefaults, chartColors } from '../utils.js';
import { AnalyticsEngine } from '../analytics.js';

export default async function AnalyticsView() {
    const user = window.appState?.user;
    if (!user) return { template: '' };

    const heatmapData = await AnalyticsEngine.getClassHeatmapData(user.uid);
    const hasData = Object.keys(heatmapData).length > 0;

    const template = `
        <div class="section-header animate-fade-in-down">
            <div>
                <h2>Deep Analytics</h2>
                <div class="section-subtitle">AI-powered insights and topic weaknesses</div>
            </div>
            
            <button class="btn btn-outline" style="border-color: var(--neon-cyan); color: var(--neon-cyan);">
                <span class="mr-2">📅</span> This Semester
            </button>
        </div>

        <div class="grid grid-2 stagger-1 animate-fade-in-up">
            <!-- Topic Heatmap -->
            <div class="card">
                <div class="section-header">
                    <h2>Topic Weakness Heatmap</h2>
                    <div style="display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--color-text-muted);">
                        Weak 
                        <div class="heatmap-cell" data-level="1" style="width:16px;height:16px;padding:0;"></div>
                        <div class="heatmap-cell" data-level="5" style="width:16px;height:16px;padding:0;"></div> 
                        Strong
                    </div>
                </div>
                
                <div class="heatmap-grid" style="grid-template-columns: repeat(2, 1fr);">
                    ${hasData ? Object.entries(heatmapData).map(([topic, score]) => {
                        const level = score >= 80 ? 5 : score >= 60 ? 4 : score >= 40 ? 3 : score >= 20 ? 2 : 1;
                        return `
                            <div class="heatmap-cell" data-level="${level}" title="Avg: ${score}%" style="border: 1px solid rgba(255,255,255,0.1);">
                                ${topic}
                                <div style="font-size: 12px; font-weight: 700; margin-top: 4px; text-shadow: 0 0 5px rgba(0,0,0,0.8);">${score}%</div>
                            </div>
                        `;
                    }).join('') : `
                        <div style="grid-column: span 2; text-align: center; color: var(--color-text-muted); padding: 2rem;">
                            No data available yet.
                        </div>
                    `}
                </div>
            </div>

            <!-- AI Insight -->
            <div class="card ai-generation-card" style="position: relative; overflow: hidden; border-color: var(--neon-purple);">
                <div style="position: absolute; top: -50px; right: -50px; width: 100px; height: 100px; background: var(--neon-purple); filter: blur(50px); opacity: 0.3;"></div>
                <div class="section-header mb-4">
                    <h2 style="display: flex; align-items: center; gap: 8px;"><span style="font-size: 24px;">🤖</span> AI Insight</h2>
                </div>
                
                ${hasData ? `
                    <h4 style="color: var(--neon-cyan); margin-bottom: 8px; text-shadow: 0 0 5px rgba(0,240,255,0.3);">Key Concerns Identified</h4>
                    <ul style="list-style: disc; margin-left: 24px; color: #FFF; margin-bottom: 24px; line-height: 1.6;">
                        ${Object.entries(heatmapData)
                            .filter(([, score]) => score < 60)
                            .map(([topic, score]) => `<li><strong>${topic} (${score}%)</strong> is severely underperforming compared to other topics.</li>`)
                            .slice(0, 2)
                            .join('')}
                        ${Object.entries(heatmapData).filter(([, score]) => score < 60).length === 0 ? '<li>No major concerns detected across topics.</li>' : ''}
                    </ul>
                    
                    <h4 style="color: var(--neon-gold); margin-bottom: 8px; text-shadow: 0 0 5px rgba(255,184,0,0.3);">Teaching Recommendation</h4>
                    <div class="quiz-explanation block" style="background: rgba(255,184,0,0.1); border: 1px solid rgba(255,184,0,0.3); color: #FFF; padding: 16px; border-radius: var(--radius-md);">
                        Consider conducting a remedial session on the weaker topics above. Generate targeted Easy-level AI quizzes to rebuild student confidence.
                    </div>
                ` : `
                    <div style="color: var(--color-text-muted); padding: 1rem 0;">Generate quizzes and have students take them to receive AI insights.</div>
                `}
            </div>
        </div>

        <div class="card mt-6 stagger-2 animate-fade-in-up">
            <div class="section-header">
                <h2>Difficulty vs. Performance</h2>
            </div>
            <div class="chart-container" style="height: 350px; position: relative;">
                <canvas id="analytics-scatter-chart"></canvas>
            </div>
        </div>
    `;

    async function init() {
        setupChartDefaults(Chart);
        const ctx = document.getElementById('analytics-scatter-chart');
        
        if (ctx) {
            // Mock difficulty data mapping for demo purposes, tying it to live topic scores
            const scatterData = hasData ? Object.entries(heatmapData).map(([topic, score], index) => {
                // random difficulty between 1.0 and 3.0 just for visual mapping since we don't store aggregate topic difficulty yet
                const difficulty = 1.0 + (index % 3) * 0.5 + Math.random() * 0.5;
                return { x: difficulty.toFixed(1), y: score, r: 12, topic: topic };
            }) : [];

            new Chart(ctx, {
                type: 'scatter',
                data: {
                    datasets: [{
                        label: 'Quiz Topics',
                        data: scatterData,
                        backgroundColor: 'rgba(0, 240, 255, 0.4)',
                        borderColor: '#00F0FF',
                        borderWidth: 2,
                        pointRadius: (ctx) => ctx.raw.r,
                        pointHoverRadius: (ctx) => ctx.raw.r + 3,
                        pointHoverBackgroundColor: '#FFF',
                        pointHoverBorderColor: '#00F0FF'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        x: {
                            title: { display: true, text: 'Average Difficulty Level (1-3)', color: '#FFF' },
                            min: 0.5, max: 3.5,
                            grid: { color: 'rgba(255,255,255,0.1)' },
                            ticks: { color: '#FFF' }
                        },
                        y: {
                            title: { display: true, text: 'Average Score (%)', color: '#FFF' },
                            min: 0, max: 100,
                            grid: { color: 'rgba(255,255,255,0.1)' },
                            ticks: { color: '#FFF' }
                        }
                    },
                    plugins: {
                        legend: { labels: { color: '#FFF' } },
                        tooltip: {
                            callbacks: {
                                label: (ctx) => {
                                    const d = ctx.raw;
                                    return `${d.topic}: Score ${d.y}%, Diff ${d.x}`;
                                }
                            }
                        }
                    }
                }
            });
        }
    }

    return { template, init };
}
