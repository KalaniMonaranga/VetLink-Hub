import mongoose from 'mongoose';

export const getCollection = (name) => mongoose.connection.db.collection(name);

const castObjectIdFilter = (filter) => {
  if (filter && typeof filter._id === 'string' && mongoose.Types.ObjectId.isValid(filter._id)) {
    return { ...filter, _id: new mongoose.Types.ObjectId(filter._id) };
  }
  return filter;
};

export const countDocuments = async (collectionName, filter = {}) =>
  getCollection(collectionName).countDocuments(castObjectIdFilter(filter));

export const findOneRaw = async (collectionName, filter = {}) =>
  getCollection(collectionName).findOne(castObjectIdFilter(filter));

export const updateOneRaw = async (collectionName, filter, update) =>
  getCollection(collectionName).updateOne(castObjectIdFilter(filter), update);

export const listIndexes = async (collectionName) => getCollection(collectionName).indexes();
