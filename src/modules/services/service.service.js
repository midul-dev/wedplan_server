import { ObjectId } from "mongodb"
import { getDB } from "../../config/db.js"


export const getAllServicesFromDB = async ({
    vendorId,
    isActive,
    status,
    limit,
    search,
    category,
    location,
    sortBy,
} = {}) => {
    const db = getDB()
    const query = {}

    if(vendorId){
        query.vendorId = vendorId
    }
    if(isActive !== undefined){
        query.isActive = String(isActive) === "true"
    }
    if(status){
        query.status = status
    }
    if(category && category !== "all"){
        query.category = category
    }
    if(location && location !== "all"){
        query.location = { $regex: location.trim(), $options: "i" }
    }
    if(search && search.trim()){
        const keyword = search.trim()
        query.$or = [
            { title: { $regex: keyword, $options: "i" } },
            { vendorName: { $regex: keyword, $options: "i" } },
            { location: { $regex: keyword, $options: "i" } },
            { description: { $regex: keyword, $options: "i" } },
        ]
    }

    const sortOptions =
        sortBy === "price-asc"
            ? { price: 1 }
            : sortBy === "price-desc"
            ? { price: -1 }
            : { createdAt: -1 }

    const cursor = db.collection("services").find(query).sort(sortOptions)
    if(limit){
        cursor.limit(Number(limit))
    }

    const result = await cursor.toArray()
    return result
}

export const createServiceInDB = async (serviceData) => {
    const db = getDB()
    const result = await db.collection("services").insertOne({...serviceData, createdAt : new Date(), status: "pending", isActive: true})
    return result
}

export const detailServiceFromDB = async (id) => {
    const db = getDB()
    return await db.collection("services").findOne({_id: new ObjectId(id)})
}

export const updateServiceInDB = async (id, updatedService) => {
    const db = getDB()
    return await db.collection("services").updateOne({_id: new ObjectId(id)}, {$set: {...updatedService, updatedAt: new Date()}})
}

export const toggleUpdateServiceinDB = async (id, isActive) => {
    const db = getDB()
    const result = await db.collection("services").updateOne({_id: new ObjectId(id)}, {$set: {isActive, updatedAt : new Date()}})
    return result
}

export const updateServiceStatusInDB = async (id, status) => {
    const db = getDB()
    return await db.collection("services").updateOne(
        { _id: new ObjectId(id) },
        { $set: { status, updatedAt: new Date() } }
    )
}

export const deleteServiceFormDB = async (id) => {
const db = getDB()
return await db.collection("services").deleteOne({_id: new ObjectId(id)})
}