import {Router,type RequestHandler} from 'express'
import {z} from 'zod'
import {db,Problem} from './core'
const text=z.string().trim().min(1).max(120)
const date=z.iso.datetime({offset:true}).transform(s=>new Date(s))
const price=z.number().min(0).max(9999999999).multipleOf(0.01)
const fields=z.strictObject({code:text.toUpperCase().regex(/^[A-Z0-9_-]{1,32}$/),name:text,venue:text,category:text,price,startsAt:date,art:z.int().min(0).max(9).optional()})
const queryPrice=z.string().trim().min(1).pipe(z.coerce.number()).pipe(price)
const filters=z.object({q:text,name:text,venue:text,category:text,from:date,to:date,minPrice:queryPrice,maxPrice:queryPrice}).partial()
const contains=(s?:string)=>s?{contains:s,mode:'insensitive' as const}:undefined
export const discover:RequestHandler=async(req,res)=>{
 const {name,venue,category,q,from,to,minPrice,maxPrice}=filters.parse(req.query)
 if((from&&to&&from>to)||(minPrice??0)>(maxPrice??Infinity))throw new Problem(400,'Range is reversed')
 res.json(await db.event.findMany({where:{
 startsAt:{gt:new Date(),gte:from,lte:to},price:{gte:minPrice,lte:maxPrice},
 name:contains(name),venue:contains(venue),category:category?{equals:category,mode:'insensitive'}:undefined,
 OR:q?[{name:contains(q)},{venue:contains(q)},{category:contains(q)},{code:contains(q)}]:undefined
 },orderBy:{startsAt:'asc'}}))
}
const admin:RequestHandler=(_,res,next)=>{
 if(res.locals.user.role!=='ADMIN')throw new Problem(403,'Administrator access required')
 next()
}
export const events=Router()
events.get(['/', '/search'],discover)
events.get('/manage',admin,async(_,res)=>{res.json(await db.event.findMany({orderBy:{startsAt:'desc'}}))})
events.post('/',admin,async(req,res)=>{
 const data=fields.extend({seats:z.int().min(0).max(1000000000)}).parse(req.body)
 res.status(201).json(await db.event.create({data}))
})
events.put('/:id',admin,async(req,res)=>{
 const data=fields.partial().refine(o=>Object.keys(o).length>0,'Provide event details').parse(req.body)
 res.json(await db.event.update({where:{id:String(req.params.id)},data}))
})
events.delete('/:id',admin,async(req,res)=>{
 await db.event.delete({where:{id:String(req.params.id)}})
 res.sendStatus(204)
})
events.post('/:id/add-seats',admin,async(req,res)=>{
 const {seats}=z.object({seats:z.int().positive().max(1000000000)}).parse(req.body)
 res.json(await db.event.update({where:{id:String(req.params.id),seats:{lte:1000000000-seats}},data:{seats:{increment:seats}}}))
})
