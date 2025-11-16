import mongoose, {isValidObjectId} from "mongoose"
import {User} from "../models/user.models.js"
import { Subscription } from "../models/subscription.models.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"
import { pipeline } from "stream"


const toggleSubscription = asyncHandler(async (req, res) => {
    const {channelId} = req.params
    // TODO: toggle subscription

    if (!isValidObjectId(channelId)) {
        
        throw new ApiError(400, "Invalid channelId!");
    }

    const channel = await User.exists({ _id: channelId })

    if(!channel){
        throw new ApiError(404, "channel not found");
    }

    const alreadySubscribed = await Subscription.findOne({channel: channelId, subscriber: req.user?._id})

    if(alreadySubscribed){
            await Subscription.findByIdAndDelete(alreadySubscribed._id)
            return res
                .status(200)
                .json(new ApiResponse(200, {subscribed: false}, "Channel unsubscribed successfully"))
        }
    
    await Subscription.create({
        subscriber: req.user?._id,
        channel: channelId
    })    

    return res
        .status(200)
        .json(new ApiResponse(200, {subscribed: true}, "Channel subscribed successfully"))

})

// controller to return subscriber list of a channel
const getUserChannelSubscribers = asyncHandler(async (req, res) => {
    const {channelId} = req.params
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    if (!isValidObjectId(channelId)) {
        
        throw new ApiError(400, "Invalid channelId!");
    }

    const channel = await User.exists({_id: channelId })

    if(!channel){
        throw new ApiError(404, "channel not found");
    }

    const subscribers = await Subscription.aggregate(
        [
            {
                $match: {
                    channel: new mongoose.Types.ObjectId(channelId)    // But in aggregations, channelId is a string, and MongoDB expects an ObjectId.
                }
            },
            {
                $lookup: {
                    from: "users",
                    localField: "subscriber",
                    foreignField: "_id",
                    as: "subscriberDetails",
                    pipeline: [
                        {
                            $project: {
                                username:1,
                                fullname: 1,
                                email: 1
                            }
                        }
                    ]
                }
            },
            {
                $skip: skip
            },
            {
                $limit: Number(limit)
            }
        ]
    )

    const totalSubscribers = await Subscription.countDocuments({ channel: channelId });

    return res
        .status(200)
        .json(new ApiResponse(200, {
            subscribers,
            totalSubscribers,
            page: Number(page),
            totalPages: Math.ceil(totalSubscribers / Number(limit))
        }, "Subscribers fetched successfully"))

})
// controller to return channel list to which user has subscribed
const getSubscribedChannels = asyncHandler(async (req, res) => {
    const { subscriberId } = req.params

    if (!isValidObjectId(subscriberId)) {
        
        throw new ApiError(400, "Invalid subscriberId!");
    }

    const subscriber = await User.exists({_id: subscriberId })

    if(!subscriber){
        throw new ApiError(404, "subscriber not found");
    }

    const channels = await Subscription.aggregate(
        [
            {
                $match: {
                    subscriber: new mongoose.Types.ObjectId(subscriberId)
                }
            },
            {
                $lookup: {
                    from: "users",
                    localField: "channel",
                    foreignField: "_id",
                    as: "channelDetails",
                    pipeline: [
                        {
                            $project: {
                                username:1,
                                fullname: 1,
                                email: 1
                            }
                        }
                    ]
                }
            },
        ]
    )

    return res
        .status(200)
        .json(new ApiResponse(200, channels, "Channels fetched successfully"))
})

export {
    toggleSubscription,
    getUserChannelSubscribers,
    getSubscribedChannels
}