// One canonical path per unordered pair. Reverse travel uses the same clock backwards.
export const paths=[
 [1,2,4.45,'桂花乘风入云'],
 [2,3,4.12,'云峡汇入江流'],
 [3,4,4.48,'江浪化沙丘'],
 [4,5,4.62,'流沙凝作暮露'],
 [5,6,4.38,'草叶舒为梧桐'],
 [6,7,4.32,'秋叶碎成冰晶'],
 [7,1,4.74,'雪融桂花灯火'],
 [1,3,4.31,'落桂追舟'],
 [1,4,4.62,'隔岸灯火连成烽燧'],
 [1,5,4.28,'桂枝垂露'],
 [1,6,4.60,'窗棂投下月影'],
 [2,4,4.20,'群山筑长城'],
 [2,5,4.51,'叠峰俯落叶尖'],
 [2,6,4.49,'山脊变飞檐'],
 [2,7,4.12,'风送雁阵'],
 [3,5,4.39,'江波折光成露'],
 [3,6,4.62,'水中月影生梧桐'],
 [3,7,4.10,'江心冰裂'],
 [4,6,4.63,'穿过关门入深院'],
 [4,7,4.18,'风沙卷雪过关山'],
 [5,7,4.35,'露华凝霜']
]
export function passage(from,to){
 const index=paths.findIndex(([a,b])=>a===from&&b===to||a===to&&b===from)
 if(index<0)throw Error('无效场景组合')
 const [start,end,duration,name]=paths[index]
 return {from,to,start,end,route:index+1,reverse:from===end,duration,name,elapsed:0}
}
