import { Injectable } from '@nestjs/common';
import { apiNotFound } from '../../shared/helpers/api-i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { User } from '../user/entities/user.entity';
import { Address } from '../profile/entities/address.entity';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';
import { OrderService } from '../order/order.service';

@Injectable()
export class ProfileService {
    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        @InjectRepository(Address)
        private readonly addressRepository: Repository<Address>,
        private readonly dataSource: DataSource,
        private readonly orderService: OrderService,
    ) {}

    async getProfile(userId: string) {
        const user = await this.userRepository.findOne({
            where: { id: userId },
            relations: ['addresses'],
        });
        if (!user) {
            apiNotFound('errors.profile.userNotFound');
        }

        return {
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                phone: user.phone,
                image: user.image,
                emailVerified: user.emailVerified,
                role: user.role,
                birthday: user.birthday,
                gender: user.gender,
                createdAt: user.createdAt,
                updatedAt: user.updatedAt,
            },
            addresses: (user.addresses ?? []).sort((a, b) => {
                if (a.isDefault !== b.isDefault) {
                    return a.isDefault ? -1 : 1;
                }
                return (
                    new Date(b.updatedAt).getTime() -
                    new Date(a.updatedAt).getTime()
                );
            }),
        };
    }

    async updateProfile(userId: string, dto: UpdateProfileDto) {
        const exists = await this.userRepository.findOne({
            where: { id: userId },
        });
        if (!exists) {
            apiNotFound('errors.profile.userNotFound');
        }

        const patch: Partial<User> = {};
        if (dto.name !== undefined) {
            patch.name = dto.name;
        }
        if (dto.phone !== undefined) {
            patch.phone = dto.phone;
        }
        if (dto.image !== undefined) {
            patch.image = dto.image;
        }
        if (dto.birthday !== undefined) {
            patch.birthday = new Date(dto.birthday);
        }
        if (dto.gender !== undefined) {
            patch.gender = dto.gender;
        }

        if (Object.keys(patch).length > 0) {
            await this.userRepository.update({ id: userId }, patch);
        }

        return this.getProfile(userId);
    }

    async listAddresses(userId: string) {
        const { addresses } = await this.getProfile(userId);
        return addresses;
    }

    async createAddress(userId: string, dto: CreateAddressDto) {
        const userUuid = await this.getUserUuid(userId);

        return await this.dataSource.transaction(async (manager) => {
            if (dto.isDefault) {
                await manager.update(
                    Address,
                    { userId: userUuid },
                    { isDefault: false },
                );
            }

            const row = manager.create(Address, {
                userId: userUuid,
                fullName: dto.fullName,
                phone: dto.phone,
                addressLine1: dto.addressLine1,
                addressLine2: dto.addressLine2 ?? null,
                city: dto.city,
                district: dto.district,
                ward: dto.ward,
                postalCode: dto.postalCode ?? null,
                isDefault: dto.isDefault ?? false,
            });

            return await manager.save(row);
        });
    }

    async updateAddress(
        userId: string,
        addressId: number,
        dto: UpdateAddressDto,
    ) {
        const userUuid = await this.getUserUuid(userId);
        const addr = await this.addressRepository.findOne({
            where: { id: addressId },
        });
        if (!addr || addr.userId !== userUuid) {
            apiNotFound('errors.profile.addressNotFound');
        }

        return await this.dataSource.transaction(async (manager) => {
            if (dto.isDefault === true) {
                await manager.update(
                    Address,
                    { userId: userUuid },
                    { isDefault: false },
                );
            }

            const next: Partial<Address> = {};
            if (dto.fullName !== undefined) {
                next.fullName = dto.fullName;
            }
            if (dto.phone !== undefined) {
                next.phone = dto.phone;
            }
            if (dto.addressLine1 !== undefined) {
                next.addressLine1 = dto.addressLine1;
            }
            if (dto.addressLine2 !== undefined) {
                next.addressLine2 = dto.addressLine2;
            }
            if (dto.city !== undefined) {
                next.city = dto.city;
            }
            if (dto.district !== undefined) {
                next.district = dto.district;
            }
            if (dto.ward !== undefined) {
                next.ward = dto.ward;
            }
            if (dto.postalCode !== undefined) {
                next.postalCode = dto.postalCode;
            }
            if (dto.isDefault !== undefined) {
                next.isDefault = dto.isDefault;
            }

            if (Object.keys(next).length > 0) {
                await manager.update(Address, { id: addressId }, next);
            }

            const updated = await manager.findOne(Address, {
                where: { id: addressId },
            });
            if (!updated) {
                apiNotFound('errors.profile.addressNotFound');
            }
            return updated;
        });
    }

    async removeAddress(userId: string, addressId: number) {
        const userUuid = await this.getUserUuid(userId);
        const addr = await this.addressRepository.findOne({
            where: { id: addressId },
        });
        if (!addr || addr.userId !== userUuid) {
            apiNotFound('errors.profile.addressNotFound');
        }

        await this.addressRepository.softDelete({ id: addressId });
        return { success: true };
    }

    async getOrderHistory(
        userId: string,
        pageNumber?: number,
        pageSize?: number,
    ) {
        return this.orderService.findOrderHistory(userId, pageNumber, pageSize);
    }

    private async getUserUuid(userId: string): Promise<string> {
        const u = await this.userRepository.findOne({ where: { id: userId } });
        if (!u) {
            apiNotFound('errors.profile.userNotFound');
        }
        return u.uuid;
    }
}
